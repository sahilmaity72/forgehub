// Pure token-bucket rate limiter (no timers, injectable clock for deterministic tests).
// Capacity = burst size allowed immediately.
// refillPerSecond = tokens added back per second up to capacity.

export function createRateLimiter({
  capacity = 8,
  refillPerSecond = 1,
  now = Date.now,
} = {}) {
  let tokens = capacity;
  let lastRefillMs = now();

  function refill() {
    const currentMs = now();
    const elapsedSeconds = Math.max(0, (currentMs - lastRefillMs) / 1000);
    if (elapsedSeconds > 0) {
      tokens = Math.min(capacity, tokens + elapsedSeconds * refillPerSecond);
      lastRefillMs = currentMs;
    }
  }

  return {
    allow() {
      refill();
      if (tokens < 1) return false;
      tokens -= 1;
      return true;
    },
  };
}
