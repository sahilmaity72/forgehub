import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  handleAvatarUpload,
  handleBannerUpload,
} from "../middleware/uploadMiddleware.js";
import {
  getMyProfile,
  getNotificationPreferences,
  getPublicProfile,
  getPublicProfileByUsername,
  linkGithub,
  removeAvatar,
  unlinkGithub,
  updateMyProfile,
  updateNotificationPreferences,
  uploadAvatar,
} from "../controllers/userController.js";
import { listDevelopers } from "../controllers/developerController.js";
import {
  changePassword,
  deleteMyAccount,
  logoutAllSessions,
  removeBanner,
  updateEmail,
  updateUsername,
  uploadBanner,
} from "../controllers/accountController.js";

const router = express.Router();

// Developer discovery (privacy-safe, excludes self and non-discoverable accounts).
router.get("/", protect, listDevelopers);

// Declare all static /me and /u/:username routes BEFORE /:id.
router.get("/me", protect, getMyProfile);
router.patch("/me", protect, updateMyProfile);
router.delete("/me", protect, deleteMyAccount);

router.post("/me/avatar", protect, handleAvatarUpload, uploadAvatar);
router.delete("/me/avatar", protect, removeAvatar);
router.post("/me/banner", protect, handleBannerUpload, uploadBanner);
router.delete("/me/banner", protect, removeBanner);

router.put("/me/github", protect, linkGithub);
router.delete("/me/github", protect, unlinkGithub);

router.get("/me/notification-preferences", protect, getNotificationPreferences);
router.put("/me/notification-preferences", protect, updateNotificationPreferences);

router.post("/me/change-password", protect, changePassword);
router.patch("/me/email", protect, updateEmail);
router.patch("/me/username", protect, updateUsername);
router.post("/me/logout-all", protect, logoutAllSessions);

router.get("/u/:username", protect, getPublicProfileByUsername);
router.get("/:id", protect, getPublicProfile);

export default router;
