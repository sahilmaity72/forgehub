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

// Mirrors server/utils/profileCompleteness.js with direct section links.
export function computeProfileCompleteness(user) {
  if (user?.profileCompleteness?.checks) {
    return user.profileCompleteness;
  }

  const hasSkills =
    (Array.isArray(user?.skills) && user.skills.length > 0) ||
    (Array.isArray(user?.skillDetails) && user.skillDetails.length > 0);

  const hasCollabPrefs = Boolean(
    (Array.isArray(user?.preferredRoles) && user.preferredRoles.length > 0) ||
      (Array.isArray(user?.preferredCategories) && user.preferredCategories.length > 0) ||
      user?.remotePreference
  );

  const checks = [
    { key: "basic", label: "Basic information", href: "/profile/edit#basic", done: Boolean(user?.name?.trim() && user?.username?.trim()) },
    { key: "avatar", label: "Profile picture", href: "/profile/edit#avatar", done: Boolean(user?.avatar) },
    { key: "bio", label: "Developer introduction", href: "/profile/edit#about", done: Boolean(user?.headline?.trim() || user?.bio?.trim()) },
    { key: "skills", label: "Technical skills", href: "/profile/edit#skills", done: hasSkills },
    { key: "github", label: "GitHub profile", href: "/profile/edit#socials", done: Boolean(user?.githubUsername?.trim()) },
    { key: "portfolio", label: "Portfolio website", href: "/profile/edit#socials", done: Boolean(user?.portfolioUrl?.trim()) },
    { key: "collab", label: "Collaboration preferences", href: "/profile/edit#collaboration", done: hasCollabPrefs },
    { key: "projects", label: "Previous projects", href: "/profile/edit#projects", done: Array.isArray(user?.previousProjects) && user.previousProjects.length > 0 },
  ];

  const completedCount = checks.filter((item) => item.done).length;
  const percent = Math.round((completedCount / checks.length) * 100);
  const missing = checks.filter((item) => !item.done);

  return { percent, checks, missing };
}
