import mongoose from "mongoose";
import cloudinary from "../config/cloudinary.js";
import User from "../models/User.js";
import Showcase from "../models/Showcase.js";
import { validateProfileUpdate } from "../utils/validators.js";
import { normalizeUsername } from "../utils/accountValidators.js";
import { parseGithubUsername } from "../utils/githubParsers.js";
import { fetchUser } from "../services/githubService.js";
import { sendGithubError } from "./githubController.js";
import { DEFAULT_PREFERENCES } from "../utils/notificationTypes.js";
import { validatePreferences } from "../utils/notificationValidators.js";
import { toPublicCard } from "../utils/showcaseMappers.js";
import { serializeMe } from "./authController.js";

const PUBLIC_PROFILE_FIELDS =
  "name username avatar banner headline location currentRole bio portfolioUrl linkedinUrl leetcodeUsername skills skillDetails interests experienceLevel availability preferredRoles preferredCategories preferredTeamSize remotePreference weeklyHours collabPreferences githubUsername githubLinkedAt pinnedRepos privacy previousProjects createdAt";

function shapePublicProfile(userDoc, showcases = []) {
  const privacy = {
    showLocation: userDoc.privacy?.showLocation ?? true,
    showSocials: userDoc.privacy?.showSocials ?? true,
    showProjects: userDoc.privacy?.showProjects ?? true,
    showGithub: userDoc.privacy?.showGithub ?? true,
  };

  return {
    _id: userDoc._id,
    name: userDoc.name,
    username: userDoc.username || "",
    avatar: userDoc.avatar || "",
    banner: userDoc.banner || "",
    headline: userDoc.headline || "",
    location: privacy.showLocation ? userDoc.location || "" : "",
    currentRole: userDoc.currentRole || "",
    bio: userDoc.bio || "",
    portfolioUrl: privacy.showSocials ? userDoc.portfolioUrl || "" : "",
    linkedinUrl: privacy.showSocials ? userDoc.linkedinUrl || "" : "",
    leetcodeUsername: privacy.showSocials ? userDoc.leetcodeUsername || "" : "",
    skills: userDoc.skills || [],
    skillDetails: userDoc.skillDetails || [],
    interests: userDoc.interests || [],
    experienceLevel: userDoc.experienceLevel || "beginner",
    availability: userDoc.availability || "available",
    preferredRoles: userDoc.preferredRoles || [],
    preferredCategories: userDoc.preferredCategories || [],
    preferredTeamSize: userDoc.preferredTeamSize ?? null,
    remotePreference: userDoc.remotePreference || "",
    weeklyHours: userDoc.weeklyHours ?? null,
    collabPreferences: {
      openToCollab: Boolean(userDoc.collabPreferences?.openToCollab),
      lookingForTeammates: Boolean(userDoc.collabPreferences?.lookingForTeammates),
      shortTerm: Boolean(userDoc.collabPreferences?.shortTerm),
      longTerm: Boolean(userDoc.collabPreferences?.longTerm),
      openSource: Boolean(userDoc.collabPreferences?.openSource),
    },
    githubUsername: privacy.showGithub ? userDoc.githubUsername || "" : "",
    githubLinkedAt: privacy.showGithub ? userDoc.githubLinkedAt || null : null,
    pinnedRepos: privacy.showGithub ? userDoc.pinnedRepos || [] : [],
    previousProjects: privacy.showProjects ? userDoc.previousProjects || [] : [],
    completedShowcases: privacy.showProjects ? showcases : [],
    createdAt: userDoc.createdAt,
  };
}

async function loadUserShowcases(userDoc) {
  if (userDoc.privacy?.showProjects === false) return [];
  const docs = await Showcase.find({ owner: userDoc._id, status: "published" })
    .sort({ publishedAt: -1, _id: -1 })
    .limit(6)
    .lean();
  return docs.map((doc) => toPublicCard(doc, userDoc));
}

function uploadBufferToCloudinary(buffer, userId) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "forgehub/avatars",
        public_id: userId.toString(),
        overwrite: true,
        invalidate: true,
        transformation: [
          { width: 400, height: 400, crop: "fill", gravity: "face" },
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

export const getMyProfile = async (req, res) => {
  return res.status(200).json(serializeMe(req.user));
};

export const updateMyProfile = async (req, res, next) => {
  try {
    const { updates, error } = validateProfileUpdate(req.body);
    if (error) return res.status(400).json({ message: error });

    if (Object.keys(updates).length === 0) {
      return res.status(200).json(serializeMe(req.user));
    }

    if (
      updates.githubUsername !== undefined &&
      updates.githubUsername.toLowerCase() !==
        (req.user.githubUsername || "").toLowerCase()
    ) {
      updates.githubLinkedAt = null;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    );
    return res.status(200).json(serializeMe(updatedUser));
  } catch (error) {
    return next(error);
  }
};

export const getPublicProfile = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    const user = await User.findById(id).select(PUBLIC_PROFILE_FIELDS).lean();
    if (!user) return res.status(404).json({ message: "User not found" });

    const showcases = await loadUserShowcases(user);
    return res.status(200).json(shapePublicProfile(user, showcases));
  } catch (error) {
    return next(error);
  }
};

export const getPublicProfileByUsername = async (req, res, next) => {
  try {
    const parsed = normalizeUsername(req.params.username);
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    const user = await User.findOne({ username: parsed.value })
      .select(PUBLIC_PROFILE_FIELDS)
      .lean();
    if (!user) return res.status(404).json({ message: "Developer not found" });

    const showcases = await loadUserShowcases(user);
    return res.status(200).json(shapePublicProfile(user, showcases));
  } catch (error) {
    return next(error);
  }
};

export const uploadAvatar = async (req, res) => {
  const fileBuffer = req.file?.buffer;
  if (!Buffer.isBuffer(fileBuffer) || fileBuffer.length === 0) {
    return res.status(400).json({ message: "No file uploaded" });
  }
  try {
    const result = await uploadBufferToCloudinary(fileBuffer, req.user._id);
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { avatar: result.secure_url } },
      { returnDocument: "after" }
    );
    return res.status(200).json(serializeMe(updatedUser));
  } catch (error) {
    console.error("Cloudinary error:", error.message);
    return res.status(502).json({ message: "Image upload failed" });
  } finally {
    if (req.file) req.file.buffer = null;
  }
};

export const removeAvatar = async (req, res) => {
  try {
    await cloudinary.uploader.destroy(`forgehub/avatars/${req.user._id}`, {
      invalidate: true,
    });
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { avatar: "" } },
      { returnDocument: "after" }
    );
    return res.status(200).json(serializeMe(updatedUser));
  } catch (error) {
    console.error("Cloudinary error:", error.message);
    return res.status(502).json({ message: "Image upload failed" });
  }
};

// Link a GitHub username after checking it exists via GitHub API.
// NOTE: This proves the account EXISTS, NOT that the user OWNS it (requires OAuth).
export const linkGithub = async (req, res, next) => {
  try {
    const parsed = parseGithubUsername(req.body?.username);
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    let ghUser;
    try {
      const result = await fetchUser(parsed.value);
      ghUser = result.data;
    } catch (err) {
      if (err?.code === "NOT_FOUND") {
        return res.status(404).json({ message: "No GitHub user with that name" });
      }
      return sendGithubError(res, err, next);
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          githubUsername: ghUser.login || parsed.value,
          githubLinkedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );
    return res.status(200).json(serializeMe(updatedUser));
  } catch (error) {
    return next(error);
  }
};

export const unlinkGithub = async (req, res, next) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { githubUsername: "", githubLinkedAt: null, pinnedRepos: [] } },
      { returnDocument: "after" }
    );
    return res.status(200).json(serializeMe(updatedUser));
  } catch (error) {
    return next(error);
  }
};

export const getNotificationPreferences = async (req, res) => {
  return res.status(200).json({
    ...DEFAULT_PREFERENCES,
    ...(req.user.notificationPrefs || {}),
  });
};

export const updateNotificationPreferences = async (req, res, next) => {
  try {
    const { updates, error } = validatePreferences(req.body);
    if (error) return res.status(400).json({ message: error });

    const setFields = {};
    for (const [key, val] of Object.entries(updates)) {
      setFields[`notificationPrefs.${key}`] = val;
    }
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: setFields },
      { returnDocument: "after" }
    );
    return res.status(200).json({
      ...DEFAULT_PREFERENCES,
      ...(updatedUser?.notificationPrefs || {}),
    });
  } catch (error) {
    return next(error);
  }
};
