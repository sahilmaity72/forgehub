const EXPERIENCE_LEVELS = ["beginner", "intermediate", "advanced"];
const AVAILABILITY_STATUSES = ["available", "limited", "unavailable"];

// GitHub allows 1-39 chars: letters, digits, single internal hyphens.
const GITHUB_USERNAME_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

function isHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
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

function validateProjects(raw) {
  if (!Array.isArray(raw)) {
    return { error: "previousProjects must be an array" };
  }
  if (raw.length > 10) {
    return { error: "previousProjects can contain at most 10 items" };
  }

  const cleaned = [];

  for (const project of raw) {
    if (!project || typeof project !== "object" || Array.isArray(project)) {
      return { error: "Each project must be an object" };
    }

    const title = typeof project.title === "string" ? project.title.trim() : "";
    if (!title || title.length > 80) {
      return { error: "Project title is required (max 80 characters)" };
    }

    const description =
      project.description === undefined ? "" : project.description;
    if (typeof description !== "string" || description.trim().length > 300) {
      return { error: "Project description must be at most 300 characters" };
    }

    const link = project.link === undefined ? "" : project.link;
    if (typeof link !== "string") {
      return { error: "Project link must be a string" };
    }
    const trimmedLink = link.trim();
    if (trimmedLink && !isHttpUrl(trimmedLink)) {
      return { error: "Project link must be a valid http(s) URL" };
    }

    cleaned.push({
      title,
      description: description.trim(),
      link: trimmedLink,
    });
  }

  return { value: cleaned };
}

// Allow-list sanitizer: ignores role, email, password, avatar, _id, etc.
export function validateProfileUpdate(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid request body" };
  }

  const updates = {};

  if (hasOwn(body, "name")) {
    if (typeof body.name !== "string") {
      return { error: "Name must be a string" };
    }
    const trimmed = body.name.trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      return { error: "Name must be between 2 and 60 characters" };
    }
    updates.name = trimmed;
  }

  if (hasOwn(body, "bio")) {
    if (typeof body.bio !== "string" || body.bio.trim().length > 500) {
      return { error: "Bio must be at most 500 characters" };
    }
    updates.bio = body.bio.trim();
  }

  if (hasOwn(body, "skills")) {
    const result = validateTagArray(body.skills, "skills");
    if (result.error) return result;
    updates.skills = result.value;
  }

  if (hasOwn(body, "interests")) {
    const result = validateTagArray(body.interests, "interests");
    if (result.error) return result;
    updates.interests = result.value;
  }

  if (hasOwn(body, "experienceLevel")) {
    if (!EXPERIENCE_LEVELS.includes(body.experienceLevel)) {
      return {
        error: "experienceLevel must be beginner, intermediate, or advanced",
      };
    }
    updates.experienceLevel = body.experienceLevel;
  }

  if (hasOwn(body, "availability")) {
    if (!AVAILABILITY_STATUSES.includes(body.availability)) {
      return {
        error: "availability must be available, limited, or unavailable",
      };
    }
    updates.availability = body.availability;
  }

  if (hasOwn(body, "githubUsername")) {
    if (typeof body.githubUsername !== "string") {
      return { error: "githubUsername must be a string" };
    }
    const trimmed = body.githubUsername.trim();
    if (trimmed && !GITHUB_USERNAME_REGEX.test(trimmed)) {
      return {
        error:
          "Invalid GitHub username (1-39 letters, digits, or single hyphens)",
      };
    }
    updates.githubUsername = trimmed;
  }

  if (hasOwn(body, "previousProjects")) {
    const result = validateProjects(body.previousProjects);
    if (result.error) return result;
    updates.previousProjects = result.value;
  }

  return { updates };
}
