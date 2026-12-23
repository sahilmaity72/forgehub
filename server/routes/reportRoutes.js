import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../sockets/rateLimiter.js";
import { createReport } from "../controllers/reportController.js";

const router = express.Router();
const reportBuckets = new Map();
const IDLE_TTL_MS = 2 * 60 * 60 * 1000;

function reportRateLimit(req, res, next) {
  const key = String(req.user?._id || req.ip || "anon");
  const now = Date.now();
  if (reportBuckets.size > 500) {
    for (const [k, entry] of reportBuckets.entries()) {
      if (now - entry.lastSeen > IDLE_TTL_MS) reportBuckets.delete(k);
    }
  }
  let entry = reportBuckets.get(key);
  if (!entry) {
    entry = {
      limiter: createRateLimiter({ capacity: 10, refillPerSecond: 10 / 3600 }),
      lastSeen: now,
    };
    reportBuckets.set(key, entry);
  }
  entry.lastSeen = now;
  if (!entry.limiter.allow()) {
    return res.status(429).json({
      message: "You have submitted too many reports. Please try again later.",
    });
  }
  return next();
}

router.post("/", protect, reportRateLimit, createReport);

export default router;
