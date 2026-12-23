import { isValidHttpUrl } from "./profileUtils";

export const PROJECT_CATEGORIES = [
  { value: "web", label: "Web" },
  { value: "mobile", label: "Mobile" },
  { value: "ai-ml", label: "AI / ML" },
  { value: "game", label: "Game" },
  { value: "data", label: "Data" },
  { value: "devtools", label: "DevTools" },
  { value: "iot", label: "IoT" },
  { value: "other", label: "Other" },
];

export const PROJECT_DIFFICULTIES = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export const PROJECT_STATUSES = [
  { value: "recruiting", label: "Recruiting" },
  { value: "in-progress", label: "In progress" },
  { value: "completed", label: "Completed" },
];

export const OPEN_POSITION_ROLES = [
  { value: "frontend", label: "Frontend" },
  { value: "backend", label: "Backend" },
  { value: "fullstack", label: "Fullstack" },
  { value: "ui-ux", label: "UI / UX" },
  { value: "ml", label: "ML / AI" },
  { value: "devops", label: "DevOps" },
  { value: "mobile", label: "Mobile" },
  { value: "qa", label: "QA" },
  { value: "other", label: "Other" },
];

export const PROJECT_SORTS = [
  { value: "newest", label: "Newest" },
  { value: "trending", label: "Trending" },
  { value: "match", label: "Best match" },
  { value: "popular", label: "Most members" },
  { value: "oldest", label: "Oldest" },
];

export function formatCategory(value) {
  return (
    PROJECT_CATEGORIES.find((item) => item.value === value)?.label || value
  );
}

export function isValidGithubRepoUrl(value) {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return false;
    if (
      parsed.hostname !== "github.com" &&
      parsed.hostname !== "www.github.com"
    ) {
      return false;
    }
    return parsed.pathname.split("/").filter(Boolean).length === 2;
  } catch {
    return false;
  }
}

export function validateProjectForm(form, currentMemberCount = 1) {
  const errors = {};

  const name = form.name.trim();
  if (name.length < 3 || name.length > 80) {
    errors.name = "Name must be between 3 and 80 characters";
  }

  const description = form.description.trim();
  if (description.length < 20 || description.length > 2000) {
    errors.description = "Description must be between 20 and 2000 characters";
  }

  const maxSize = Number(form.maxTeamSize);
  if (!Number.isInteger(maxSize) || maxSize < 2 || maxSize > 20) {
    errors.maxTeamSize = "Team size must be a whole number between 2 and 20";
  } else if (maxSize < currentMemberCount) {
    errors.maxTeamSize = `Team size cannot be less than current members (${currentMemberCount})`;
  }

  const repo = form.githubRepo.trim();
  if (repo && !isValidGithubRepoUrl(repo)) {
    errors.githubRepo = "Use a valid https://github.com/owner/repo URL";
  }

  const live = form.liveLink.trim();
  if (live && !isValidHttpUrl(live)) {
    errors.liveLink = "Use a valid http(s) URL";
  }

  return errors;
}
