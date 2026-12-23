import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { createRateLimiter } from "../sockets/rateLimiter.js";
import { getAdminStats, getAuditLog } from "../controllers/adminStatsController.js";
import {
  getAdminUser,
  listAdminUsers,
  suspendAdminUser,
  unsuspendAdminUser,
} from "../controllers/adminUsersController.js";
import {
  deleteAdminProject,
  featureAdminShowcase,
  getAdminReport,
  hideAdminShowcase,
  listAdminProjects,
  listAdminReports,
  listAdminShowcases,
  resolveAdminReport,
  restoreAdminShowcase,
  unfeatureAdminShowcase,
} from "../controllers/adminModerationController.js";

const router = express.Router();
const adminBuckets = new Map();
const IDLE_TTL_MS = 10 * 60 * 1000;

function adminRateLimit(req, res, next) {
  const key = String(req.user?._id || req.ip || "admin");
  const now = Date.now();
  if (adminBuckets.size > 200) {
    for (const [k, entry] of adminBuckets.entries()) {
      if (now - entry.lastSeen > IDLE_TTL_MS) adminBuckets.delete(k);
    }
  }
  let entry = adminBuckets.get(key);
  if (!entry) {
    // 120 requests per minute per admin (2 tokens/sec refill).
    entry = {
      limiter: createRateLimiter({ capacity: 120, refillPerSecond: 2 }),
      lastSeen: now,
    };
    adminBuckets.set(key, entry);
  }
  entry.lastSeen = now;
  if (!entry.limiter.allow()) {
    return res.status(429).json({ message: "Too many admin requests" });
  }
  return next();
}

// Every admin route requires a valid non-suspended DB session, role === "admin", and rate limit.
router.use(protect, requireAdmin, adminRateLimit);

// ORDER MATTERS: declare static routes (/stats, /audit, and list routes)
// before any /:id route so Express never treats them as ObjectId parameters.
router.get("/stats", getAdminStats);
router.get("/audit", getAuditLog);

router.get("/users", listAdminUsers);
router.get("/users/:id", getAdminUser);
router.post("/users/:id/suspend", suspendAdminUser);
router.post("/users/:id/unsuspend", unsuspendAdminUser);

router.get("/reports", listAdminReports);
router.get("/reports/:id", getAdminReport);
router.post("/reports/:id/resolve", resolveAdminReport);

router.get("/showcases", listAdminShowcases);
router.post("/showcases/:id/hide", hideAdminShowcase);
router.post("/showcases/:id/restore", restoreAdminShowcase);
router.post("/showcases/:id/feature", featureAdminShowcase);
router.post("/showcases/:id/unfeature", unfeatureAdminShowcase);

router.get("/projects", listAdminProjects);
router.delete("/projects/:id", deleteAdminProject);

export default router;
