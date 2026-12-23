import bcrypt from "bcryptjs";
import cloudinary from "../config/cloudinary.js";
import User from "../models/User.js";
import Project from "../models/Project.js";
import CollaborationRequest from "../models/CollaborationRequest.js";
import Like from "../models/Like.js";
import Bookmark from "../models/Bookmark.js";
import Notification from "../models/Notification.js";
import {
  normalizeEmail,
  normalizeUsername,
  validateNewPassword,
} from "../utils/accountValidators.js";
import { createExpiringToken } from "../utils/tokenUtils.js";
import { sendVerificationEmail } from "../services/emailService.js";
import { deleteProjectCascade } from "../services/projectCascade.js";
import { disconnectUser } from "../services/realtime.js";
import { generateToken, serializeMe } from "./authController.js";

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

function uploadBannerBuffer(buffer, userId) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "forgehub/banners",
        public_id: userId.toString(),
        overwrite: true,
        invalidate: true,
        transformation: [
          { width: 1600, height: 500, crop: "fill", gravity: "auto" },
          { quality: "auto", fetch_format: "auto" },
        ],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== "string" || !currentPassword) {
      return res.status(400).json({ message: "Current password is required" });
    }
    const pwRes = validateNewPassword(newPassword);
    if (pwRes.error) return res.status(400).json({ message: pwRes.error });

    const user = await User.findById(req.user._id).select("+password");
    if (!user) return res.status(404).json({ message: "User not found" });

    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) return res.status(401).json({ message: "Current password is incorrect" });

    user.password = await bcrypt.hash(pwRes.value, 10);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    await disconnectUser(user._id, "").catch(() => {});
    return res.status(200).json({
      message: "Password updated. Other sessions have been signed out.",
      token: generateToken(user),
    });
  } catch (error) {
    return next(error);
  }
};

export const updateEmail = async (req, res, next) => {
  try {
    const { email, currentPassword } = req.body ?? {};
    if (typeof currentPassword !== "string" || !currentPassword) {
      return res.status(400).json({ message: "Current password is required" });
    }
    const emailRes = normalizeEmail(email);
    if (emailRes.error) return res.status(400).json({ message: emailRes.error });

    const user = await User.findById(req.user._id).select("+password");
    if (!user) return res.status(404).json({ message: "User not found" });

    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) return res.status(401).json({ message: "Current password is incorrect" });

    if (emailRes.value === user.email) {
      return res.status(200).json(serializeMe(user));
    }

    const exists = await User.findOne({ email: emailRes.value, _id: { $ne: user._id } }).lean();
    if (exists) return res.status(409).json({ message: "Email already in use" });

    const verify = createExpiringToken({ ttlMs: VERIFY_TTL_MS });
    user.email = emailRes.value;
    user.emailVerified = false;
    user.emailVerificationTokenHash = verify.tokenHash;
    user.emailVerificationExpiresAt = verify.expiresAt;
    await user.save();

    sendVerificationEmail({ to: user.email, name: user.name, token: verify.token }).catch(() => {});
    return res.status(200).json(serializeMe(user));
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: "Email already in use" });
    }
    return next(error);
  }
};

export const updateUsername = async (req, res, next) => {
  try {
    const raw = req.body?.username;
    if (raw === "" || raw === null) {
      const updated = await User.findByIdAndUpdate(
        req.user._id,
        { $unset: { username: 1 } },
        { returnDocument: "after" }
      );
      return res.status(200).json(serializeMe(updated));
    }

    const resUser = normalizeUsername(raw);
    if (resUser.error) return res.status(400).json({ message: resUser.error });

    const exists = await User.findOne({ username: resUser.value, _id: { $ne: req.user._id } }).lean();
    if (exists) return res.status(409).json({ message: "Username is already taken" });

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { username: resUser.value } },
      { returnDocument: "after" }
    );
    return res.status(200).json(serializeMe(updated));
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: "Username is already taken" });
    }
    return next(error);
  }
};

export const logoutAllSessions = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
    await disconnectUser(req.user._id, "").catch(() => {});
    return res.status(200).json({ message: "Signed out of all sessions." });
  } catch (error) {
    return next(error);
  }
};

export const deleteMyAccount = async (req, res, next) => {
  try {
    const { currentPassword, confirm } = req.body ?? {};
    if (confirm !== "DELETE") {
      return res.status(400).json({ message: "Type DELETE to confirm account removal" });
    }
    if (typeof currentPassword !== "string" || !currentPassword) {
      return res.status(400).json({ message: "Current password is required" });
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user) return res.status(404).json({ message: "User not found" });

    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) return res.status(401).json({ message: "Current password is incorrect" });

    if (user.role === "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return res.status(409).json({ message: "The last admin account cannot be deleted" });
      }
    }

    // Delete only projects OWNED by this user (never touch teammates' owned projects).
    const ownedProjects = await Project.find({ owner: user._id }).select("_id").lean();
    for (const proj of ownedProjects) {
      await deleteProjectCascade(proj);
      await Project.deleteOne({ _id: proj._id });
    }

    await Promise.all([
      Project.updateMany(
        { members: user._id },
        { $pull: { members: user._id, memberRoles: { user: user._id } } }
      ),
      CollaborationRequest.deleteMany({ applicant: user._id }),
      Like.deleteMany({ user: user._id }),
      Bookmark.deleteMany({ user: user._id }),
      Notification.deleteMany({ recipient: user._id }),
      cloudinary.uploader.destroy(`forgehub/avatars/${user._id}`, { invalidate: true }).catch(() => {}),
      cloudinary.uploader.destroy(`forgehub/banners/${user._id}`, { invalidate: true }).catch(() => {}),
    ]);

    await User.deleteOne({ _id: user._id });
    await disconnectUser(user._id, "").catch(() => {});
    return res.status(200).json({ message: "Your account has been deleted." });
  } catch (error) {
    return next(error);
  }
};

export const uploadBanner = async (req, res) => {
  const fileBuffer = req.file?.buffer;
  if (!Buffer.isBuffer(fileBuffer) || fileBuffer.length === 0) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  try {
    const result = await uploadBannerBuffer(fileBuffer, req.user._id);
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { banner: result.secure_url } },
      { returnDocument: "after" }
    );
    return res.status(200).json(serializeMe(updatedUser));
  } catch (error) {
    console.error("Cloudinary banner error:", error.message);
    return res.status(502).json({ message: "Banner upload failed" });
  } finally {
    if (req.file) req.file.buffer = null;
  }
};

export const removeBanner = async (req, res) => {
  try {
    await cloudinary.uploader.destroy(`forgehub/banners/${req.user._id}`, {
      invalidate: true,
    });
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { banner: "" } },
      { returnDocument: "after" }
    );
    return res.status(200).json(serializeMe(updatedUser));
  } catch (error) {
    console.error("Cloudinary banner error:", error.message);
    return res.status(502).json({ message: "Banner removal failed" });
  }
};
