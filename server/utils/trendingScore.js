// Pure trending scorer: no database access, no external analytics.
// Combines real engagement signals with time decay so stale projects naturally
// fade and brand-new empty projects do not automatically outrank active teams.

const MS_PER_HOUR = 60 * 60 * 1000;

export function getUtcDayKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Compute a transparent, deterministic trending score.
 * Higher score = stronger recent activity relative to age.
 */
export function computeTrendingScore(signals = {}, now = Date.now()) {
  const recentViews = Math.max(0, Number(signals.recentViews) || 0);
  const bookmarkCount = Math.max(0, Number(signals.bookmarkCount) || 0);
  const recentRequests = Math.max(0, Number(signals.recentRequests) || 0);
  const activeMembers = Math.max(0, Number(signals.memberCount) || 0);

  const activityRaw =
    recentViews * 1 +
    bookmarkCount * 3 +
    recentRequests * 4 +
    Math.min(activeMembers, 10) * 1.5;

  const refTimestamp = signals.lastActivityAt || signals.createdAt || now;
  const refMs = new Date(refTimestamp).getTime();
  const ageHours = Number.isFinite(refMs)
    ? Math.max(0, (now - refMs) / MS_PER_HOUR)
    : 0;

  // Mild time decay (Hacker News style): keeps active recent projects ahead.
  const decayed = activityRaw / Math.pow(ageHours + 2, 1.15);
  return Math.round(decayed * 100) / 100;
}
