// Pure stats, UTC daily time-series, activity throttle, and TTL cache helpers.
// Clock (`now`) is injectable so tests never need real timers or sleeps.

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function toDayKey(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fillDailySeries(rows = [], days = 30, now = Date.now()) {
  const countDays = Number.isInteger(days) && days > 0 ? days : 30;
  const nowDate = now instanceof Date ? now : new Date(now);
  const todayUtcMs = Date.UTC(
    nowDate.getUTCFullYear(),
    nowDate.getUTCMonth(),
    nowDate.getUTCDate()
  );

  // Sum duplicate date rows while ignoring bad keys or values outside the window.
  const counts = new Map();
  if (Array.isArray(rows)) {
    for (const row of rows) {
      if (!row || typeof row.date !== "string" || !DAY_KEY_REGEX.test(row.date)) {
        continue;
      }
      const n = Number(row.count);
      if (!Number.isFinite(n)) continue;
      counts.set(row.date, (counts.get(row.date) || 0) + n);
    }
  }

  const series = [];
  for (let i = countDays - 1; i >= 0; i -= 1) {
    const key = toDayKey(todayUtcMs - i * DAY_MS);
    series.push({ date: key, count: counts.get(key) || 0 });
  }
  return series;
}

export function shouldTouchActivity(
  lastActiveAt,
  now = Date.now(),
  everyMs = 60 * 60 * 1000
) {
  if (!lastActiveAt) return true;
  const lastMs =
    lastActiveAt instanceof Date
      ? lastActiveAt.getTime()
      : new Date(lastActiveAt).getTime();
  if (Number.isNaN(lastMs)) return true;
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  return nowMs - lastMs >= everyMs;
}

// TTL cache that coalesces concurrent misses (single-flight) and never caches errors.
export function createTtlCache({ ttlMs = 60 * 1000, now = Date.now } = {}) {
  const entries = new Map();
  const inFlight = new Map();

  async function getOrCompute(key, fn) {
    const cached = entries.get(key);
    if (cached && now() < cached.expiresAt) {
      return cached.value;
    }

    if (inFlight.has(key)) {
      return inFlight.get(key);
    }

    const promise = Promise.resolve()
      .then(() => fn())
      .then((value) => {
        entries.set(key, { value, expiresAt: now() + ttlMs });
        inFlight.delete(key);
        return value;
      })
      .catch((err) => {
        // Never cache failures so the next caller retries cleanly.
        inFlight.delete(key);
        throw err;
      });

    inFlight.set(key, promise);
    return promise;
  }

  function clear() {
    entries.clear();
  }

  return { getOrCompute, clear };
}
