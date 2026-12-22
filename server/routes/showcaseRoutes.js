import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { optionalAuth } from "../middleware/optionalAuth.js";
import {
  engagementRateLimit,
  publicRateLimit,
} from "../middleware/publicRateLimit.js";
import {
  featuredShowcases,
  getShowcase,
  listShowcases,
} from "../controllers/showcasePublicController.js";
import {
  bookmarkShowcase,
  getMyBookmarks,
  getViewerState,
  likeShowcase,
  unbookmarkShowcase,
  unlikeShowcase,
} from "../controllers/showcaseEngagementController.js";

const router = express.Router();

// ORDER MATTERS: declare every static route BEFORE /:slug so Express never
// treats "featured", "state", or "bookmarks" as a showcase slug.
router.get("/featured", publicRateLimit, featuredShowcases);
router.get("/state", protect, engagementRateLimit, getViewerState);
router.get("/bookmarks/mine", protect, engagementRateLimit, getMyBookmarks);

// Public browsing (no login required).
router.get("/", publicRateLimit, listShowcases);
router.get("/:slug", publicRateLimit, optionalAuth, getShowcase);

// Authenticated engagement actions.
router.put("/:slug/like", protect, engagementRateLimit, likeShowcase);
router.delete("/:slug/like", protect, engagementRateLimit, unlikeShowcase);
router.put("/:slug/bookmark", protect, engagementRateLimit, bookmarkShowcase);
router.delete("/:slug/bookmark", protect, engagementRateLimit, unbookmarkShowcase);

export default router;
