// Pure allow-list validators for Phase 2 auth, account, and enhanced profile fields.
export const USERNAME_REGEX = /^[a-z0-9](?:[a-z0-9_-]{1,22}[a-z0-9])$/; // 3-24 chars
export const LEETCODE_USERNAME_REGEX = /^[a-zA-Z0-9_-]{1,30}$/;
export const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

export const SKILL_CATEGORIES = [
  "language",
  "frontend",
  "backend",
  "database",
  "framework",
  "tool",
  "other",
];
export const SKILL_LEVELS = ["beginner", "intermediate", "advanced"];
export const REMOTE_PREFERENCES = ["remote", "hybrid", "in-person", "flexible"];
export const PINNED_REPO_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}\/[A-Za-z0-9._-]{1,100}$/;

export function normalizeUsername(raw) {
  if (typeof raw !== "string") return { error: "Username must be a string" };
  const val = raw.trim().toLowerCase();
  if (!USERNAME_REGEX.test(val)) {
    return {
      error: "Username must be 3–24 chars (letters, digits, _ or -; cannot start/end with _ or -)",
    };
  }
  return { value: val };
}

export function normalizeEmail(raw) {
  if (typeof raw !== "string") return { error: "Email must be a string" };
  const val = raw.trim().toLowerCase();
  if (!BASIC_EMAIL_REGEX.test(val)) {
    return { error: "Please provide a valid email" };
  }
  return { value: val };
}

export function validateNewPassword(raw) {
  if (typeof raw !== "string") return { error: "Password must be a string" };
  if (raw.length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` };
  }
  if (raw.length > MAX_PASSWORD_LENGTH) {
    return { error: `Password must be at most ${MAX_PASSWORD_LENGTH} characters` };
  }
  return { value: raw };
}

export function validateSafeHttpUrl(raw, fieldName, { requiredHost } = {}) {
  if (typeof raw !== "string") return { error: `${fieldName} must be a string` };
  const trimmed = raw.trim();
  if (!trimmed) return { value: "" };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { error: `${fieldName} must use http or https` };
    }
    if (parsed.username || parsed.password) {
      return { error: `${fieldName} must not include credentials` };
    }
    if (requiredHost) {
      const host = parsed.hostname.toLowerCase();
      if (host !== requiredHost && !host.endsWith(`.${requiredHost}`)) {
        return { error: `${fieldName} must be a valid ${requiredHost} URL` };
      }
    }
    return { value: trimmed };
  } catch {
    return { error: `${fieldName} must be a valid URL` };
  }
}

export function validateSkillDetails(raw) {
  if (!Array.isArray(raw)) {
    return { error: "skillDetails must be an array" };
  }
  if (raw.length > 20) {
    return { error: "skillDetails can contain at most 20 items" };
  }
  const seen = new Set();
  const cleaned = [];
  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return { error: "Each skill entry must be an object" };
    }
    const name = typeof item.name === "string" ? item.name.trim().toLowerCase() : "";
    if (name.length < 1 || name.length > 30) {
      return { error: "Each skill name must be 1 to 30 characters" };
    }
    if (seen.has(name)) continue;
    seen.add(name);

    const category =
      item.category === undefined ? "other" : String(item.category);
    if (!SKILL_CATEGORIES.includes(category)) {
      return { error: "Invalid skill category" };
    }

    const level =
      item.level === undefined ? "intermediate" : String(item.level);
    if (!SKILL_LEVELS.includes(level)) {
      return { error: "Invalid skill proficiency level" };
    }

    let years = null;
    if (item.years !== undefined && item.years !== null && item.years !== "") {
      const n = Number(item.years);
      if (!Number.isFinite(n) || n < 0 || n > 50) {
        return { error: "Skill years must be between 0 and 50" };
      }
      years = Math.round(n * 10) / 10;
    }
    cleaned.push({ name, category, level, years });
  }
  return { value: cleaned };
}

export function validatePinnedRepos(raw) {
  if (!Array.isArray(raw)) return { error: "pinnedRepos must be an array" };
  if (raw.length > 4) return { error: "You can pin at most 4 repositories" };
  const seen = new Set();
  const cleaned = [];
  for (const item of raw) {
    if (typeof item !== "string") return { error: "Each pinned repo must be a string" };
    const val = item.trim();
    if (!PINNED_REPO_REGEX.test(val) || val.includes("..")) {
      return { error: "Each pinned repo must use owner/repo format" };
    }
    const key = val.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push(val);
    }
  }
  return { value: cleaned };
}
