import { createRateLimiter } from "../sockets/rateLimiter.js";

const IDLE_TTL_MS = 5 * 60 * 1000;

export function createIpRateLimit({
  capacity = 20,
  refillPerSecond = 1, // 60 requests per minute
  retryAfterSec = 10,
  now = Date.now,
} = {}) {
  const buckets = new Map();

  function prune(currentMs) {
    for (const [key, entry] of buckets.entries()) {
      if (currentMs - entry.lastSeen > IDLE_TTL_MS) buckets.delete(key);
    }
  }

  return function publicRateLimit(req, res, next) {
    const key = req.ip || "unknown";
    const currentMs = now();
    if (buckets.size > 500) prune(currentMs);

    let entry = buckets.get(key);
    if (!entry) {
      entry = {
        limiter: createRateLimiter({ capacity, refillPerSecond, now }),
        lastSeen: currentMs,
      };
      buckets.set(key, entry);
    }
    entry.lastSeen = currentMs;

    if (!entry.limiter.allow()) {
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        message: "Too many requests. Please slow down and try again shortly.",
      });
    }
    return next();
  };
}

export const publicRateLimit = createIpRateLimit({ capacity: 20, refillPerSecond: 1 });
export const engagementRateLimit = createUserRateLimit();

function createUserRateLimit() {
  const buckets = new Map();
  return function engagementLimit(req, res, next) {
    const key = String(req.user?._id || req.ip || "anon");
    const currentMs = Date.now();
    if (buckets.size > 500) {
      for (const [k, entry] of buckets.entries()) {
        if (currentMs - entry.lastSeen > IDLE_TTL_MS) buckets.delete(k);
      }
    }
    let entry = buckets.get(key);
    if (!entry) {
      entry = {
        limiter: createRateLimiter({ capacity: 30, refillPerSecond: 0.5 }),
        lastSeen: currentMs,
      };
      buckets.set(key, entry);
    }
    entry.lastSeen = currentMs;
    if (!entry.limiter.allow()) {
      return res.status(429).json({
        message: "Too many actions. Please wait a moment and try again.",
      });
    }
    return next();
  };
}
