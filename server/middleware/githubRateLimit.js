import { createRateLimiter } from "../sockets/rateLimiter.js";

const REQUESTS_PER_MINUTE = 30;
const IDLE_TTL_MS = 5 * 60 * 1000;

// Reuses the token-bucket factory from sockets/rateLimiter.js to protect
// /api/github/* at 30 requests/min per user, pruning idle buckets so memory
// cannot grow without bound.
export function createGithubRateLimitMiddleware({
  capacity = REQUESTS_PER_MINUTE,
  refillPerSecond = REQUESTS_PER_MINUTE / 60,
  now = Date.now,
} = {}) {
  const buckets = new Map();

  function pruneIdle(currentMs) {
    for (const [key, entry] of buckets.entries()) {
      if (currentMs - entry.lastSeen > IDLE_TTL_MS) {
        buckets.delete(key);
      }
    }
  }

  return function githubRateLimit(req, res, next) {
    const userId = String(req.user?._id || req.ip || "anon");
    const currentMs = now();

    if (buckets.size > 500) pruneIdle(currentMs);

    let entry = buckets.get(userId);
    if (!entry) {
      entry = {
        limiter: createRateLimiter({ capacity, refillPerSecond, now }),
        lastSeen: currentMs,
      };
      buckets.set(userId, entry);
    }
    entry.lastSeen = currentMs;

    if (!entry.limiter.allow()) {
      return res.status(429).json({
        message: "Too many GitHub requests. Please wait a moment and try again.",
      });
    }

    return next();
  };
}

export const githubRateLimit = createGithubRateLimitMiddleware();
