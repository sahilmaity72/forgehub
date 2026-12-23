import { GITHUB_USERNAME_REGEX } from "./githubParsers.js";
import { PROJECT_CATEGORIES } from "./constants.js";
import {
  LEETCODE_USERNAME_REGEX,
  REMOTE_PREFERENCES,
  validatePinnedRepos,
  validateSafeHttpUrl,
  validateSkillDetails,
} from "./accountValidators.js";

const EXPERIENCE_LEVELS = ["beginner", "intermediate", "advanced"];
const AVAILABILITY_STATUSES = ["available", "limited", "unavailable"];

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

  if (hasOwn(body, "headline")) {
    if (typeof body.headline !== "string" || body.headline.trim().length > 120) {
      return { error: "headline must be at most 120 characters" };
    }
    updates.headline = body.headline.trim();
  }

  if (hasOwn(body, "location")) {
    if (typeof body.location !== "string" || body.location.trim().length > 80) {
      return { error: "location must be at most 80 characters" };
    }
    updates.location = body.location.trim();
  }

  if (hasOwn(body, "currentRole")) {
    if (typeof body.currentRole !== "string" || body.currentRole.trim().length > 80) {
      return { error: "currentRole must be at most 80 characters" };
    }
    updates.currentRole = body.currentRole.trim();
  }

  if (hasOwn(body, "portfolioUrl")) {
    const res = validateSafeHttpUrl(body.portfolioUrl, "portfolioUrl");
    if (res.error) return res;
    updates.portfolioUrl = res.value;
  }

  if (hasOwn(body, "linkedinUrl")) {
    const res = validateSafeHttpUrl(body.linkedinUrl, "linkedinUrl", {
      requiredHost: "linkedin.com",
    });
    if (res.error) return res;
    updates.linkedinUrl = res.value;
  }

  if (hasOwn(body, "leetcodeUsername")) {
    if (typeof body.leetcodeUsername !== "string") {
      return { error: "leetcodeUsername must be a string" };
    }
    const val = body.leetcodeUsername.trim();
    if (val && !LEETCODE_USERNAME_REGEX.test(val)) {
      return { error: "Invalid LeetCode username (letters, digits, _ or -, max 30 chars)" };
    }
    updates.leetcodeUsername = val;
  }

  if (hasOwn(body, "skillDetails")) {
    const res = validateSkillDetails(body.skillDetails);
    if (res.error) return res;
    updates.skillDetails = res.value;
    // Keep flat skills[] in sync so Phase 5 Smart Matching keeps working identically.
    updates.skills = res.value.map((item) => item.name);
  }

  if (hasOwn(body, "preferredRoles")) {
    const res = validateTagArray(body.preferredRoles, "preferredRoles");
    if (res.error) return res;
    updates.preferredRoles = res.value;
  }

  if (hasOwn(body, "preferredCategories")) {
    if (!Array.isArray(body.preferredCategories)) {
      return { error: "preferredCategories must be an array" };
    }
    const unique = [...new Set(body.preferredCategories)];
    if (!unique.every((c) => typeof c === "string" && PROJECT_CATEGORIES.includes(c))) {
      return { error: "Invalid project category in preferredCategories" };
    }
    updates.preferredCategories = unique;
  }

  if (hasOwn(body, "preferredTeamSize")) {
    if (body.preferredTeamSize === null || body.preferredTeamSize === "") {
      updates.preferredTeamSize = null;
    } else {
      const n = Number(body.preferredTeamSize);
      if (!Number.isInteger(n) || n < 2 || n > 20) {
        return { error: "preferredTeamSize must be an integer between 2 and 20" };
      }
      updates.preferredTeamSize = n;
    }
  }

  if (hasOwn(body, "remotePreference")) {
    if (typeof body.remotePreference !== "string" || ![...REMOTE_PREFERENCES, ""].includes(body.remotePreference)) {
      return { error: "Invalid remotePreference" };
    }
    updates.remotePreference = body.remotePreference;
  }

  if (hasOwn(body, "weeklyHours")) {
    if (body.weeklyHours === null || body.weeklyHours === "") {
      updates.weeklyHours = null;
    } else {
      const n = Number(body.weeklyHours);
      if (!Number.isFinite(n) || n < 1 || n > 80) {
        return { error: "weeklyHours must be between 1 and 80" };
      }
      updates.weeklyHours = Math.round(n);
    }
  }

  if (hasOwn(body, "pinnedRepos")) {
    const res = validatePinnedRepos(body.pinnedRepos);
    if (res.error) return res;
    updates.pinnedRepos = res.value;
  }

  if (hasOwn(body, "privacy")) {
    if (!body.privacy || typeof body.privacy !== "object" || Array.isArray(body.privacy)) {
      return { error: "privacy must be an object" };
    }
    const allowedPrivacy = [
      "showLocation",
      "showSocials",
      "showProjects",
      "showGithub",
      "isDiscoverable",
    ];
    for (const key of allowedPrivacy) {
      if (hasOwn(body.privacy, key)) {
        if (typeof body.privacy[key] !== "boolean") {
          return { error: `privacy.${key} must be a boolean` };
        }
        updates[`privacy.${key}`] = body.privacy[key];
      }
    }
  }

  if (hasOwn(body, "collabPreferences")) {
    if (
      !body.collabPreferences ||
      typeof body.collabPreferences !== "object" ||
      Array.isArray(body.collabPreferences)
    ) {
      return { error: "collabPreferences must be an object" };
    }
    const allowedCollab = [
      "openToCollab",
      "lookingForTeammates",
      "shortTerm",
      "longTerm",
      "openSource",
    ];
    for (const key of allowedCollab) {
      if (hasOwn(body.collabPreferences, key)) {
        if (typeof body.collabPreferences[key] !== "boolean") {
          return { error: `collabPreferences.${key} must be a boolean` };
        }
        updates[`collabPreferences.${key}`] = body.collabPreferences[key];
      }
    }
  }

  return { updates };
}
