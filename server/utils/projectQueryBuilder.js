import { CATEGORIES, DIFFICULTIES, STATUSES } from "./projectValidators.js";

function parseCsvTags(raw) {
  if (typeof raw !== "string") return [];
  const seen = new Set();
  const list = [];

  for (const part of raw.split(",")) {
    const tag = part.trim().toLowerCase();
    if (tag.length >= 1 && tag.length <= 30 && !seen.has(tag)) {
      seen.add(tag);
      list.push(tag);
      if (list.length >= 20) break;
    }
  }

  return list;
}

function parsePositiveInt(raw, fallback) {
  if (typeof raw !== "string" && typeof raw !== "number") return fallback;
  const num = Number.parseInt(raw, 10);
  return Number.isFinite(num) && num >= 1 ? num : fallback;
}

// Safely builds a MongoDB filter from whitelisted query parameters only.
// Raw objects (e.g. ?category[$ne]=web) are ignored because we require typeof === "string".
export function buildProjectQuery(query = {}) {
  const filter = {};

  if (typeof query.search === "string") {
    const search = query.search.trim().slice(0, 100);
    // Use MongoDB's text index instead of raw RegExp to prevent ReDoS/regex injection.
    if (search) {
      filter.$text = { $search: search };
    }
  }

  if (typeof query.category === "string" && CATEGORIES.includes(query.category)) {
    filter.category = query.category;
  }

  if (typeof query.status === "string" && STATUSES.includes(query.status)) {
    filter.status = query.status;
  }

  if (
    typeof query.difficulty === "string" &&
    DIFFICULTIES.includes(query.difficulty)
  ) {
    filter.difficulty = query.difficulty;
  }

  const skills = parseCsvTags(query.skills);
  if (skills.length > 0) {
    filter.requiredSkills = { $in: skills };
  }

  const tech = parseCsvTags(query.tech);
  if (tech.length > 0) {
    filter.technologies = { $in: tech };
  }

  if (query.teamSize === "open") {
    filter.$expr = { $lt: [{ $size: "$members" }, "$maxTeamSize"] };
  }

  const minSize = parsePositiveInt(query.minSize, null);
  const maxSize = parsePositiveInt(query.maxSize, null);
  if (minSize !== null || maxSize !== null) {
    filter.maxTeamSize = {};
    if (minSize !== null) filter.maxTeamSize.$gte = Math.min(minSize, 20);
    if (maxSize !== null) filter.maxTeamSize.$lte = Math.min(maxSize, 20);
  }

  const sort =
    query.sort === "oldest" ||
    query.sort === "popular" ||
    query.sort === "match"
      ? query.sort
      : "newest";

  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(50, parsePositiveInt(query.limit, 12));
  const skip = (page - 1) * limit;

  return { filter, sort, page, limit, skip };
}
