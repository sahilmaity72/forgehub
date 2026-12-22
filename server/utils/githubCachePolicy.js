// Pure TTL cache policy helpers (zero DB or network imports).
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const TTL_MS = Object.freeze({
  user: 60 * MINUTE,
  repos: 30 * MINUTE,
  repo: 30 * MINUTE,
  languages: 6 * HOUR,
  notFound: 5 * MINUTE,
});

// Keep entries for 7 days so ForgeHub can serve stale data when GitHub is down.
export const STALE_RETENTION_MS = 7 * DAY;

const SAFE_PART_REGEX = /^[a-z0-9._-]+$/;

export function ttlFor(kind) {
  return Object.hasOwn(TTL_MS, kind) ? TTL_MS[kind] : 30 * MINUTE;
}

export function buildCacheKey(kind, ...parts) {
  const cleanKind = String(kind || "").trim().toLowerCase();
  if (!cleanKind || !SAFE_PART_REGEX.test(cleanKind)) {
    throw new Error("Invalid cache key kind");
  }

  const cleanedParts = parts.map((part) => {
    const val = String(part ?? "").trim().toLowerCase();
    if (!val || !SAFE_PART_REGEX.test(val)) {
      throw new Error("Invalid cache key segment");
    }
    return val;
  });

  return [cleanKind, ...cleanedParts].join(":");
}

export function isFresh(entry, now = Date.now()) {
  if (!entry || !entry.freshUntil) return false;
  return new Date(entry.freshUntil).getTime() > now;
}

export function isUsableStale(entry, now = Date.now()) {
  if (!entry || entry.status !== 200 || entry.data === undefined || !entry.expiresAt) {
    return false;
  }
  return new Date(entry.expiresAt).getTime() > now;
}
