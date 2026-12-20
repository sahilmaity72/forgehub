export const GITHUB_USERNAME_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

export function getInitials(name) {
  if (!name || typeof name !== "string") return "FH";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function computeProfileCompleteness(user) {
  const checks = [
    { key: "avatar", label: "Avatar", done: Boolean(user?.avatar) },
    { key: "bio", label: "Bio", done: Boolean(user?.bio?.trim()) },
    {
      key: "skills",
      label: "Skills",
      done: Array.isArray(user?.skills) && user.skills.length > 0,
    },
    {
      key: "interests",
      label: "Interests",
      done: Array.isArray(user?.interests) && user.interests.length > 0,
    },
    {
      key: "github",
      label: "GitHub",
      done: Boolean(user?.githubUsername?.trim()),
    },
    {
      key: "projects",
      label: "Project",
      done:
        Array.isArray(user?.previousProjects) &&
        user.previousProjects.length > 0,
    },
  ];

  const completedCount = checks.filter((item) => item.done).length;
  const percent = Math.round((completedCount / checks.length) * 100);
  const missing = checks.filter((item) => !item.done);

  return { percent, checks, missing };
}
