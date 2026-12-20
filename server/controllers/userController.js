import mongoose from "mongoose";
import cloudinary from "../config/cloudinary.js";
import User from "../models/User.js";
import { validateProfileUpdate } from "../utils/validators.js";

const PUBLIC_PROFILE_FIELDS =
  "name avatar bio skills interests experienceLevel availability githubUsername previousProjects createdAt";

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
  return res.status(200).json(req.user);
};

export const updateMyProfile = async (req, res) => {
  try {
    const { updates, error } = validateProfileUpdate(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    // Ignore non-allow-listed fields; skip DB write if nothing editable was sent.
    if (Object.keys(updates).length === 0) {
      return res.status(200).json(req.user);
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    );

    return res.status(200).json(updatedUser);
  } catch (error) {
    console.error("Update profile error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const getPublicProfile = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const user = await User.findById(id).select(PUBLIC_PROFILE_FIELDS);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json(user);
  } catch (error) {
    console.error("Get public profile error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const uploadAvatar = async (req, res) => {
  try {
    const result = await uploadBufferToCloudinary(req.file.buffer, req.user._id);

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { avatar: result.secure_url } },
      { returnDocument: "after" }
    );

    return res.status(200).json(updatedUser);
  } catch (error) {
    console.error("Cloudinary error:", error.message);
    return res.status(502).json({ message: "Image upload failed" });
  }
};

export const removeAvatar = async (req, res) => {
  try {
    const publicId = `forgehub/avatars/${req.user._id}`;
    await cloudinary.uploader.destroy(publicId, { invalidate: true });

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { avatar: "" } },
      { returnDocument: "after" }
    );

    return res.status(200).json(updatedUser);
  } catch (error) {
    console.error("Cloudinary error:", error.message);
    return res.status(502).json({ message: "Image upload failed" });
  }
};
