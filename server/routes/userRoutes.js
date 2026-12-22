import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { handleAvatarUpload } from "../middleware/uploadMiddleware.js";
import {
  getMyProfile,
  getNotificationPreferences,
  getPublicProfile,
  linkGithub,
  removeAvatar,
  unlinkGithub,
  updateMyProfile,
  updateNotificationPreferences,
  uploadAvatar,
} from "../controllers/userController.js";

const router = express.Router();

// Declare /me routes BEFORE /:id, otherwise Express treats "me" as the :id param
// and getPublicProfile would fail with 400 "Invalid user ID".
router.get("/me", protect, getMyProfile);
router.patch("/me", protect, updateMyProfile);
router.post("/me/avatar", protect, handleAvatarUpload, uploadAvatar);
router.delete("/me/avatar", protect, removeAvatar);
router.put("/me/github", protect, linkGithub);
router.delete("/me/github", protect, unlinkGithub);
router.get("/me/notification-preferences", protect, getNotificationPreferences);
router.put("/me/notification-preferences", protect, updateNotificationPreferences);
router.get("/:id", protect, getPublicProfile);

export default router;
