import { PROJECT_CATEGORIES } from "./constants.js";
import { clampPage } from "./pagination.js";

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const ALLOWED_SORTS = ["newest", "popular"];

// Reject ASCII control chars except newline (\n) and carriage return (\r).
function hasBadControlChars(text) {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if ((code <= 0x1f && code !== 0x0a && code !== 0x0d) || code === 0x7f) {
      return true;
    }
  }
  return false;
}

function isSafeHttpUrlNoCreds(value) {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    return true;
  } catch {
    return false;
  }
}

function normalizeTechStack(raw) {
  if (!Array.isArray(raw)) return { error: "techStack must be an array of strings" };
  if (raw.length > 15) return { error: "techStack can contain at most 15 items" };

  const seen = new Set();
  const result = [];
  for (const item of raw) {
    if (typeof item !== "string") return { error: "Each techStack item must be a string" };
    const cleaned = item.trim().toLowerCase();
    if (cleaned.length < 1 || cleaned.length > 30) {
      return { error: "Each techStack item must be 1 to 30 characters" };
    }
    if (!seen.has(cleaned)) {
      seen.add(cleaned);
      result.push(cleaned);
    }
  }
  return { value: result };
}

// Allow-list validator: NEVER accepts status, slug, project, owner, likeCount, featured, or screenshots.
export function validateShowcaseDraft(body, { isPartial = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid request body" };
  }

  const updates = {};

  if (!isPartial || hasOwn(body, "title")) {
    const val = typeof body.title === "string" ? body.title.trim() : "";
    if (val.length < 3 || val.length > 80) {
      return { error: "title must be between 3 and 80 characters" };
    }
    if (hasBadControlChars(val)) return { error: "title contains invalid characters" };
    updates.title = val;
  }

  if (!isPartial || hasOwn(body, "tagline")) {
    const val = typeof body.tagline === "string" ? body.tagline.trim() : "";
    if (val.length < 10 || val.length > 120) {
      return { error: "tagline must be between 10 and 120 characters" };
    }
    if (hasBadControlChars(val)) return { error: "tagline contains invalid characters" };
    updates.tagline = val;
  }

  if (!isPartial || hasOwn(body, "description")) {
    const val = typeof body.description === "string" ? body.description.trim() : "";
    if (val.length < 50 || val.length > 3000) {
      return { error: "description must be between 50 and 3000 characters" };
    }
    if (hasBadControlChars(val)) return { error: "description contains invalid characters" };
    updates.description = val;
  }

  if (hasOwn(body, "techStack")) {
    const res = normalizeTechStack(body.techStack);
    if (res.error) return res;
    updates.techStack = res.value;
  }

  if (hasOwn(body, "liveLink")) {
    if (typeof body.liveLink !== "string") return { error: "liveLink must be a string" };
    const val = body.liveLink.trim();
    if (val && !isSafeHttpUrlNoCreds(val)) {
      return { error: "liveLink must be a valid http(s) URL without credentials" };
    }
    updates.liveLink = val;
  }

  return { updates };
}

export function validateScreenshotMeta(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid request body" };
  }
  const updates = {};

  if (hasOwn(body, "alt")) {
    if (typeof body.alt !== "string") return { error: "alt must be a string" };
    const val = body.alt.trim();
    if (val.length > 150) return { error: "alt must be at most 150 characters" };
    if (hasBadControlChars(val)) return { error: "alt contains invalid characters" };
    updates.alt = val;
  }

  if (hasOwn(body, "caption")) {
    if (typeof body.caption !== "string") return { error: "caption must be a string" };
    const val = body.caption.trim();
    if (val.length > 200) return { error: "caption must be at most 200 characters" };
    if (hasBadControlChars(val)) return { error: "caption contains invalid characters" };
    updates.caption = val;
  }

  return { updates };
}

export function validateReorder(body, currentIds = []) {
  if (!body || typeof body !== "object" || !Array.isArray(body.order)) {
    return { error: "order must be an array of screenshot IDs" };
  }
  const expected = currentIds.map(String);
  if (body.order.length !== expected.length) {
    return { error: "order must include every screenshot ID exactly once" };
  }
  const expectedSet = new Set(expected);
  const seen = new Set();
  for (const rawId of body.order) {
    const id = typeof rawId === "string" ? rawId : "";
    if (!expectedSet.has(id) || seen.has(id)) {
      return { error: "order must include every screenshot ID exactly once" };
    }
    seen.add(id);
  }
  return { updates: { order: body.order } };
}

export function validateShowcaseListQuery(query = {}) {
  const q =
    typeof query.q === "string" && query.q.trim().length >= 1
      ? query.q.trim().slice(0, 60)
      : undefined;

  const category =
    typeof query.category === "string" && PROJECT_CATEGORIES.includes(query.category)
      ? query.category
      : undefined;

  let tech;
  if (typeof query.tech === "string") {
    const seen = new Set();
    const list = [];
    for (const part of query.tech.split(",")) {
      const tag = part.trim().toLowerCase();
      if (tag.length >= 1 && tag.length <= 30 && !seen.has(tag)) {
        seen.add(tag);
        list.push(tag);
        if (list.length >= 5) break;
      }
    }
    if (list.length > 0) tech = list;
  }

  const sort =
    typeof query.sort === "string" && ALLOWED_SORTS.includes(query.sort)
      ? query.sort
      : "newest";

  const { page, limit, skip } = clampPage(query.page, query.limit, {
    maxPage: 100,
    maxLimit: 24,
  });

  return { q, category, tech, sort, page, limit, skip };
}
