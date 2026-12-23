// Strict whitelist mappers: the ONLY code allowed to shape admin API output.
// Never exposes password hashes, notificationPrefs, tokens, publicIds, chat
// messages, tasks, join-request text, or team member emails.

function safeHttpsUrl(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.startsWith("https://") ? trimmed : null;
}

function mapMiniUser(user) {
  if (!user) return null;
  if (typeof user === "object" && user._id) {
    return { _id: user._id, name: user.name || "Unknown" };
  }
  return { _id: user, name: "Unknown" };
}

export function toAdminUser(user) {
  if (!user) return null;
  return {
    _id: user._id,
    name: user.name || "",
    email: user.email || "",
    avatar: safeHttpsUrl(user.avatar),
    role: user.role || "user",
    status: user.status || "active",
    suspendedReason: user.suspendedReason || "",
    createdAt: user.createdAt || null,
    lastActiveAt: user.lastActiveAt || null,
  };
}

export function toAdminReport(report) {
  if (!report) return null;
  return {
    _id: report._id,
    targetType: report.targetType,
    targetId: report.targetId,
    snapshot: {
      label: report.snapshot?.label || "",
      ownerId: report.snapshot?.ownerId || null,
      slug: report.snapshot?.slug || "",
    },
    reporter: mapMiniUser(report.reporter),
    reason: report.reason,
    details: report.details || "",
    status: report.status,
    resolution: report.resolution || null,
    actionTaken: report.actionTaken || null,
    resolutionNote: report.resolutionNote || "",
    resolvedBy: mapMiniUser(report.resolvedBy),
    resolvedAt: report.resolvedAt || null,
    createdAt: report.createdAt || null,
  };
}

export function toAdminShowcase(showcase, { openReports = 0 } = {}) {
  if (!showcase) return null;
  const shots = Array.isArray(showcase.screenshots) ? showcase.screenshots : [];
  const coverUrl = shots[0] ? safeHttpsUrl(shots[0].url) : null;
  return {
    _id: showcase._id,
    title: showcase.title || "",
    slug: showcase.slug || "",
    status: showcase.status || "draft",
    featured: Boolean(showcase.featured),
    likeCount: Math.max(0, Number(showcase.likeCount) || 0),
    hiddenReason: showcase.hiddenReason || "",
    screenshotCount: shots.length,
    coverUrl,
    openReports,
    owner: mapMiniUser(showcase.owner),
    publishedAt: showcase.publishedAt || null,
    createdAt: showcase.createdAt || null,
  };
}

export function toAdminProject(project, { openReports = 0 } = {}) {
  if (!project) return null;
  const memberCount = Array.isArray(project.members)
    ? project.members.length
    : Number(project.memberCount) || 0;
  return {
    _id: project._id,
    name: project.name || "",
    category: project.category || "other",
    status: project.status || "recruiting",
    owner: mapMiniUser(project.owner),
    memberCount,
    maxTeamSize: project.maxTeamSize || 0,
    openReports,
    createdAt: project.createdAt || null,
  };
}

export function toAuditEntry(entry) {
  if (!entry) return null;
  return {
    _id: entry._id,
    action: entry.action,
    summary: entry.summary || "",
    actor: entry.actor ? mapMiniUser(entry.actor) : null,
    targetType: entry.targetType || "",
    targetId: entry.targetId || null,
    meta: entry.meta && typeof entry.meta === "object" ? entry.meta : {},
    createdAt: entry.createdAt || null,
  };
}
