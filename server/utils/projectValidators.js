export const CATEGORIES = [
  "web",
  "mobile",
  "ai-ml",
  "game",
  "data",
  "devtools",
  "iot",
  "other",
];
export const DIFFICULTIES = ["beginner", "intermediate", "advanced"];
export const STATUSES = ["recruiting", "in-progress", "completed"];
export const VISIBILITIES = ["public", "private"];
export const POSITION_ROLES = [
  "frontend",
  "backend",
  "fullstack",
  "ui-ux",
  "ml",
  "devops",
  "mobile",
  "qa",
  "other",
];

function validateOpenPositions(raw) {
  if (!Array.isArray(raw)) {
    return { error: "openPositions must be an array" };
  }
  if (raw.length > 10) {
    return { error: "openPositions can contain at most 10 entries" };
  }
  const seen = new Set();
  const cleaned = [];
  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return { error: "Each open position must be an object" };
    }
    const role = typeof item.role === "string" ? item.role.trim().toLowerCase() : "";
    if (!POSITION_ROLES.includes(role)) {
      return { error: `Invalid open position role: ${role || "(empty)"}` };
    }
    const count = item.count === undefined ? 1 : Number(item.count);
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      return { error: "Open position count must be an integer between 1 and 20" };
    }
    if (!seen.has(role)) {
      seen.add(role);
      cleaned.push({ role, count });
    }
  }
  return { value: cleaned };
}

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isValidGithubRepoUrl(value) {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return false;
    if (
      parsed.hostname !== "github.com" &&
      parsed.hostname !== "www.github.com"
    ) {
      return false;
    }
    const parts = parsed.pathname.split("/").filter(Boolean);
    return parts.length === 2;
  } catch {
    return false;
  }
}

function validateTagArray(raw, fieldName) {
  if (!Array.isArray(raw)) {
    return { error: `${fieldName} must be an array of strings` };
  }
  if (raw.length > 20) {
    return { error: `${fieldName} can contain at most 20 items` };
  }

  const seen = new Set();
  const cleaned = [];

  for (const item of raw) {
    if (typeof item !== "string") {
      return { error: `Each item in ${fieldName} must be a string` };
    }
    const normalized = item.trim().toLowerCase();
    if (normalized.length < 1 || normalized.length > 30) {
      return {
        error: `Each item in ${fieldName} must be between 1 and 30 characters`,
      };
    }
    if (!seen.has(normalized)) {
      seen.add(normalized);
      cleaned.push(normalized);
    }
  }

  return { value: cleaned };
}

// Allow-list validator: NEVER accepts owner, members, or _id from req.body.
export function validateProjectInput(body, { isPartial = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid request body" };
  }

  const data = {};

  if (!isPartial || hasOwn(body, "name")) {
    const val = typeof body.name === "string" ? body.name.trim() : "";
    if (val.length < 3 || val.length > 80) {
      return { error: "name must be between 3 and 80 characters" };
    }
    data.name = val;
  }

  if (!isPartial || hasOwn(body, "description")) {
    const val =
      typeof body.description === "string" ? body.description.trim() : "";
    if (val.length < 20 || val.length > 2000) {
      return { error: "description must be between 20 and 2000 characters" };
    }
    data.description = val;
  }

  if (!isPartial || hasOwn(body, "category")) {
    if (!CATEGORIES.includes(body.category)) {
      return { error: `category must be one of: ${CATEGORIES.join(", ")}` };
    }
    data.category = body.category;
  }

  if (!isPartial || hasOwn(body, "difficulty")) {
    if (!DIFFICULTIES.includes(body.difficulty)) {
      return { error: `difficulty must be one of: ${DIFFICULTIES.join(", ")}` };
    }
    data.difficulty = body.difficulty;
  }

  if (!isPartial || hasOwn(body, "maxTeamSize")) {
    if (
      typeof body.maxTeamSize !== "number" ||
      !Number.isInteger(body.maxTeamSize) ||
      body.maxTeamSize < 2 ||
      body.maxTeamSize > 20
    ) {
      return { error: "maxTeamSize must be an integer between 2 and 20" };
    }
    data.maxTeamSize = body.maxTeamSize;
  }

  if (hasOwn(body, "status")) {
    if (!STATUSES.includes(body.status)) {
      return { error: `status must be one of: ${STATUSES.join(", ")}` };
    }
    data.status = body.status;
  }

  if (hasOwn(body, "requiredSkills")) {
    const res = validateTagArray(body.requiredSkills, "requiredSkills");
    if (res.error) return res;
    data.requiredSkills = res.value;
  }

  if (hasOwn(body, "technologies")) {
    const res = validateTagArray(body.technologies, "technologies");
    if (res.error) return res;
    data.technologies = res.value;
  }

  if (hasOwn(body, "githubRepo")) {
    if (typeof body.githubRepo !== "string") {
      return { error: "githubRepo must be a string" };
    }
    const val = body.githubRepo.trim();
    if (val && !isValidGithubRepoUrl(val)) {
      return {
        error: "githubRepo must be a valid https://github.com/owner/repo URL",
      };
    }
    data.githubRepo = val;
  }

  if (hasOwn(body, "liveLink")) {
    if (typeof body.liveLink !== "string") {
      return { error: "liveLink must be a string" };
    }
    const val = body.liveLink.trim();
    if (val && !isValidHttpUrl(val)) {
      return { error: "liveLink must be a valid http(s) URL" };
    }
    data.liveLink = val;
  }

  if (hasOwn(body, "shortDescription")) {
    if (typeof body.shortDescription !== "string" || body.shortDescription.trim().length > 160) {
      return { error: "shortDescription must be at most 160 characters" };
    }
    data.shortDescription = body.shortDescription.trim();
  }

  if (hasOwn(body, "goals")) {
    if (typeof body.goals !== "string" || body.goals.trim().length > 1000) {
      return { error: "goals must be at most 1000 characters" };
    }
    data.goals = body.goals.trim();
  }

  if (hasOwn(body, "expectedOutcomes")) {
    if (typeof body.expectedOutcomes !== "string" || body.expectedOutcomes.trim().length > 1000) {
      return { error: "expectedOutcomes must be at most 1000 characters" };
    }
    data.expectedOutcomes = body.expectedOutcomes.trim();
  }

  if (hasOwn(body, "openPositions")) {
    const res = validateOpenPositions(body.openPositions);
    if (res.error) return res;
    data.openPositions = res.value;
  }

  if (hasOwn(body, "visibility")) {
    if (!VISIBILITIES.includes(body.visibility)) {
      return { error: "visibility must be public or private" };
    }
    data.visibility = body.visibility;
  }

  if (hasOwn(body, "isPublished")) {
    if (typeof body.isPublished !== "boolean") {
      return { error: "isPublished must be a boolean" };
    }
    data.isPublished = body.isPublished;
  }

  return { data };
}
