import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../sockets/rateLimiter.js";
import {
  deleteNotification,
  getUnreadCount,
  listNotifications,
  markAllRead,
  markOneRead,
} from "../controllers/notificationController.js";

const router = express.Router();

const buckets = new Map();
function notificationRateLimit(req, res, next) {
  const userId = String(req.user?._id || req.ip || "anon");
  if (buckets.size > 1000) buckets.clear();
  let limiter = buckets.get(userId);
  if (!limiter) {
    limiter = createRateLimiter({ capacity: 60, refillPerSecond: 1 });
    buckets.set(userId, limiter);
  }
  if (!limiter.allow()) {
    return res.status(429).json({
      message: "Too many notification requests. Please slow down.",
    });
  }
  return next();
}

// Every notification route requires authentication and shares the 60/min bucket.
router.use(protect, notificationRateLimit);

// Declare static routes (/unread-count, /read-all) BEFORE /:id routes so Express
// never tries to interpret "unread-count" or "read-all" as a notification ID.
router.get("/unread-count", getUnreadCount);
router.patch("/read-all", markAllRead);
router.get("/", listNotifications);
router.patch("/:id/read", markOneRead);
router.delete("/:id", deleteNotification);

export default router;
