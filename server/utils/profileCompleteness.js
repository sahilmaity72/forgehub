// Pure shared profile-completeness calculator (zero DB or Express imports).
// Each check links directly to the relevant section anchor on /profile/edit.

export function computeProfileCompleteness(user) {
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

  const completedCount = checks.filter((c) => c.done).length;
  const percent = Math.round((completedCount / checks.length) * 100);
  const missing = checks.filter((c) => !c.done);

  return { percent, checks, missing };
}
