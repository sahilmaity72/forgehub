import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import {
  normalizeEmail,
  normalizeUsername,
  validateNewPassword,
} from "../utils/accountValidators.js";
import { createExpiringToken, hashToken } from "../utils/tokenUtils.js";
import { computeProfileCompleteness } from "../utils/profileCompleteness.js";
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "../services/emailService.js";
import { disconnectUser } from "../services/realtime.js";

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const RESET_TTL_MS = 60 * 60 * 1000; // 1 hour

export function generateToken(user) {
  const id = user?._id ? user._id.toString() : String(user);
  const tv = typeof user?.tokenVersion === "number" ? user.tokenVersion : 0;
  return jwt.sign({ id, tv }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

export function serializeMe(user) {
  return {
    _id: user._id,
    name: user.name,
    username: user.username || "",
    email: user.email,
    emailVerified: Boolean(user.emailVerified),
    role: user.role,
    status: user.status,
    avatar: user.avatar || "",
    banner: user.banner || "",
    headline: user.headline || "",
    location: user.location || "",
    currentRole: user.currentRole || "",
    bio: user.bio || "",
    portfolioUrl: user.portfolioUrl || "",
    linkedinUrl: user.linkedinUrl || "",
    leetcodeUsername: user.leetcodeUsername || "",
    skills: user.skills || [],
    skillDetails: user.skillDetails || [],
    interests: user.interests || [],
    experienceLevel: user.experienceLevel || "beginner",
    availability: user.availability || "available",
    preferredRoles: user.preferredRoles || [],
    preferredCategories: user.preferredCategories || [],
    preferredTeamSize: user.preferredTeamSize ?? null,
    remotePreference: user.remotePreference || "",
    weeklyHours: user.weeklyHours ?? null,
    githubUsername: user.githubUsername || "",
    githubLinkedAt: user.githubLinkedAt || null,
    pinnedRepos: user.pinnedRepos || [],
    privacy: {
      showLocation: user.privacy?.showLocation ?? true,
      showSocials: user.privacy?.showSocials ?? true,
      showProjects: user.privacy?.showProjects ?? true,
      showGithub: user.privacy?.showGithub ?? true,
      isDiscoverable: user.privacy?.isDiscoverable ?? true,
    },
    collabPreferences: {
      openToCollab: Boolean(user.collabPreferences?.openToCollab),
      lookingForTeammates: Boolean(user.collabPreferences?.lookingForTeammates),
      shortTerm: Boolean(user.collabPreferences?.shortTerm),
      longTerm: Boolean(user.collabPreferences?.longTerm),
      openSource: Boolean(user.collabPreferences?.openSource),
    },
    previousProjects: user.previousProjects || [],
    profileCompleteness: computeProfileCompleteness(user),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export const register = async (req, res, next) => {
  try {
    const { name, email, username, password } = req.body ?? {};
    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "All fields are required" });
    }

    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 60) {
      return res.status(400).json({ message: "Name must be between 2 and 60 characters" });
    }

    const emailRes = normalizeEmail(email);
    if (emailRes.error) return res.status(400).json({ message: emailRes.error });

    const pwRes = validateNewPassword(password);
    if (pwRes.error) return res.status(400).json({ message: pwRes.error });

    let cleanUsername;
    if (username !== undefined && username !== "") {
      const userRes = normalizeUsername(username);
      if (userRes.error) return res.status(400).json({ message: userRes.error });
      cleanUsername = userRes.value;
    }

    const existingEmail = await User.findOne({ email: emailRes.value });
    if (existingEmail) {
      return res.status(409).json({ message: "Email already registered" });
    }
    if (cleanUsername) {
      const existingHandle = await User.findOne({ username: cleanUsername });
      if (existingHandle) {
        return res.status(409).json({ message: "Username is already taken" });
      }
    }

    const hashedPassword = await bcrypt.hash(pwRes.value, 10);
    const verify = createExpiringToken({ ttlMs: VERIFY_TTL_MS });

    const user = await User.create({
      name: trimmedName,
      email: emailRes.value,
      ...(cleanUsername ? { username: cleanUsername } : {}),
      password: hashedPassword,
      emailVerified: false,
      emailVerificationTokenHash: verify.tokenHash,
      emailVerificationExpiresAt: verify.expiresAt,
      tokenVersion: 0,
    });

    sendVerificationEmail({ to: user.email, name: user.name, token: verify.token }).catch(() => {});

    return res.status(201).json({
      _id: user._id,
      name: user.name,
      username: user.username || "",
      email: user.email,
      emailVerified: false,
      token: generateToken(user),
    });
  } catch (error) {
    if (error?.code === 11000) {
      const key = error.keyPattern ? Object.keys(error.keyPattern)[0] : "email";
      return res.status(409).json({
        message: key === "username" ? "Username is already taken" : "Email already registered",
      });
    }
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, identifier, password } = req.body ?? {};
    const rawId = typeof identifier === "string" ? identifier : email;

    // Reject non-strings (prevents NoSQL operator objects like { $ne: "" }).
    if (typeof rawId !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "Email/username and password are required" });
    }

    const normalized = rawId.trim().toLowerCase();
    if (!normalized || !password) {
      return res.status(400).json({ message: "Email/username and password are required" });
    }

    const query = normalized.includes("@")
      ? { email: normalized }
      : { username: normalized };
    const user = await User.findOne(query).select("+password");

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Check suspension AFTER verifying the password so strangers cannot probe account status.
    if (user.status === "suspended") {
      return res.status(403).json({
        message: "Your account has been suspended",
        code: "ACCOUNT_SUSPENDED",
        reason: user.suspendedReason || "",
      });
    }

    return res.status(200).json({
      _id: user._id,
      name: user.name,
      username: user.username || "",
      email: user.email,
      emailVerified: Boolean(user.emailVerified),
      token: generateToken(user),
    });
  } catch (error) {
    return next(error);
  }
};

export const getMe = async (req, res) => {
  return res.status(200).json(serializeMe(req.user));
};

export const verifyEmail = async (req, res, next) => {
  try {
    const rawToken = typeof req.body?.token === "string" ? req.body.token.trim() : "";
    if (!rawToken) return res.status(400).json({ message: "Verification token is required" });

    const tokenHash = hashToken(rawToken);
    // Atomic single-use consume: prevents two concurrent requests from both succeeding.
    const user = await User.findOneAndUpdate(
      {
        emailVerificationTokenHash: tokenHash,
        emailVerificationExpiresAt: { $gt: new Date() },
      },
      {
        $set: { emailVerified: true },
        $unset: {
          emailVerificationTokenHash: 1,
          emailVerificationExpiresAt: 1,
        },
      },
      { returnDocument: "after" }
    );
    if (!user) {
      return res.status(400).json({ message: "Verification link is invalid or expired" });
    }

    return res.status(200).json({ message: "Email verified successfully" });
  } catch (error) {
    return next(error);
  }
};

export const resendVerification = async (req, res, next) => {
  try {
    if (req.user.emailVerified) {
      return res.status(200).json({ message: "Your email is already verified" });
    }

    const verify = createExpiringToken({ ttlMs: VERIFY_TTL_MS });
    await User.findByIdAndUpdate(req.user._id, {
      $set: {
        emailVerificationTokenHash: verify.tokenHash,
        emailVerificationExpiresAt: verify.expiresAt,
      },
    });
    await sendVerificationEmail({
      to: req.user.email,
      name: req.user.name,
      token: verify.token,
    });
    return res.status(200).json({ message: "Verification email sent" });
  } catch (error) {
    return next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const emailRes = normalizeEmail(req.body?.email);
    if (emailRes.error) return res.status(400).json({ message: emailRes.error });

    const genericMsg = "If an account exists with that email, a reset link has been sent.";
    const user = await User.findOne({ email: emailRes.value });
    if (!user || user.status === "suspended") {
      return res.status(200).json({ message: genericMsg });
    }

    const reset = createExpiringToken({ ttlMs: RESET_TTL_MS });
    await User.findByIdAndUpdate(user._id, {
      $set: {
        passwordResetTokenHash: reset.tokenHash,
        passwordResetExpiresAt: reset.expiresAt,
      },
    });
    await sendPasswordResetEmail({ to: user.email, name: user.name, token: reset.token });

    return res.status(200).json({ message: genericMsg });
  } catch (error) {
    return next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const rawToken = typeof req.body?.token === "string" ? req.body.token.trim() : "";
    if (!rawToken) return res.status(400).json({ message: "Reset token is required" });

    const pwRes = validateNewPassword(req.body?.password);
    if (pwRes.error) return res.status(400).json({ message: pwRes.error });

    const tokenHash = hashToken(rawToken);
    const hashedPassword = await bcrypt.hash(pwRes.value, 10);
    // Atomic single-use consume: guarantees a reset link works at most once even under concurrency.
    const user = await User.findOneAndUpdate(
      {
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: { $gt: new Date() },
      },
      {
        $set: { password: hashedPassword },
        $unset: {
          passwordResetTokenHash: 1,
          passwordResetExpiresAt: 1,
        },
        $inc: { tokenVersion: 1 },
      },
      { returnDocument: "after" }
    );
    if (!user) {
      return res.status(400).json({ message: "Reset link is invalid or expired" });
    }

    await disconnectUser(user._id, "").catch(() => {});
    return res.status(200).json({ message: "Password updated. Please log in with your new password." });
  } catch (error) {
    return next(error);
  }
};
