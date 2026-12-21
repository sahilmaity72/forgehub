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

  return { data };
}
