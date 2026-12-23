import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { shouldTouchActivity } from "../utils/stats.js";

const ACTIVITY_WINDOW_MS = 60 * 60 * 1000; // 1 hour

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized, no token" });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res.status(401).json({ message: "Not authorized, no token" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Always read role, status, and tokenVersion from MongoDB (never trust token claims).
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }

    // Revoke tokens issued before a password change, password reset, or logout-all.
    // Pre-migration tokens without `tv` default to 0 for backward compatibility.
    const tokenTv = typeof decoded.tv === "number" ? decoded.tv : 0;
    const currentTv = typeof user.tokenVersion === "number" ? user.tokenVersion : 0;
    if (tokenTv !== currentTv) {
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }

    if (user.status === "suspended") {
      return res.status(403).json({
        message: "Your account has been suspended",
        code: "ACCOUNT_SUSPENDED",
        reason: user.suspendedReason || "",
      });
    }

    // Throttled, fire-and-forget activity update (never slows down or breaks requests).
    const now = new Date();
    if (shouldTouchActivity(user.lastActiveAt, now, ACTIVITY_WINDOW_MS)) {
      const cutoff = new Date(now.getTime() - ACTIVITY_WINDOW_MS);
      User.updateOne(
        {
          _id: user._id,
          $or: [{ lastActiveAt: null }, { lastActiveAt: { $lt: cutoff } }],
        },
        { $set: { lastActiveAt: now } }
      ).catch((err) => {
        console.error("Activity touch failed:", err?.message || "error");
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (
      error?.name === "TokenExpiredError" ||
      error?.name === "JsonWebTokenError" ||
      error?.name === "NotBeforeError"
    ) {
      return res
        .status(401)
        .json({ message: "Not authorized, token invalid or expired" });
    }
    return next(error);
  }
};
