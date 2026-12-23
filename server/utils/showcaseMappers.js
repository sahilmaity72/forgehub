// Strict whitelist mappers: the ONLY code allowed to shape public showcase output.
// Never exposes emails, roles, project/owner IDs, publicIds, or moderation notes.

function safeHttpsUrl(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.startsWith("https://") ? trimmed : null;
}

function safeGithubRepoUrl(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.startsWith("https://github.com/") ? trimmed : null;
}

function safeLiveLink(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (parsed.username || parsed.password) return null;
    return trimmed;
  } catch {
    return null;
  }
}

export function publishChecklist(showcase, project) {
  const missing = [];
  if (project?.status !== "completed") {
    missing.push("Project must be marked completed");
  }
  if (!showcase?.title || showcase.title.trim().length < 3) {
    missing.push("Add a showcase title (3-80 characters)");
  }
  if (!showcase?.tagline || showcase.tagline.trim().length < 10) {
    missing.push("Add a tagline (10-120 characters)");
  }
  if (!showcase?.description || showcase.description.trim().length < 50) {
    missing.push("Add a description (at least 50 characters)");
  }
  if (!Array.isArray(showcase?.screenshots) || showcase.screenshots.length < 1) {
    missing.push("Upload at least 1 screenshot");
  }

  return { ready: missing.length === 0, missing };
}

export function toPublicCard(showcase, owner) {
  const shots = Array.isArray(showcase?.screenshots) ? showcase.screenshots : [];
  const firstShot = shots[0];
  const coverUrl = firstShot ? safeHttpsUrl(firstShot.url) : null;

  return {
    slug: showcase.slug,
    title: showcase.title,
    tagline: showcase.tagline,
    category: showcase.category,
    techStack: Array.isArray(showcase.techStack) ? showcase.techStack : [],
    cover: coverUrl ? { url: coverUrl, alt: firstShot.alt || "" } : null,
    likeCount: Math.max(0, Number(showcase.likeCount) || 0),
    publishedAt: showcase.publishedAt || null,
    owner: owner
      ? {
          name: owner.name || "Developer",
          avatar: safeHttpsUrl(owner.avatar),
        }
      : { name: "Developer", avatar: null },
  };
}

export function toPublicDetail(showcase, project, members = [], owner = null) {
  const card = toPublicCard(showcase, owner);
  const roleEntries = Array.isArray(project?.memberRoles) ? project.memberRoles : [];
  const roleMap = new Map(roleEntries.map((r) => [String(r.user), r]));

  const publicMembers = (Array.isArray(members) ? members : [])
    .filter((m) => {
      const entry = roleMap.get(String(m._id));
      return !entry?.hideFromShowcase;
    })
    .map((m) => ({
      _id: m._id,
      name: m.name || "Member",
      avatar: safeHttpsUrl(m.avatar),
      role: roleMap.get(String(m._id))?.role || "other",
    }));

  const screenshots = (Array.isArray(showcase?.screenshots) ? showcase.screenshots : [])
    .map((s) => {
      const url = safeHttpsUrl(s.url);
      if (!url) return null;
      return {
        id: s._id || s.id,
        url,
        alt: s.alt || "",
        caption: s.caption || "",
      };
    })
    .filter(Boolean);

  return {
    ...card,
    description: showcase.description || "",
    screenshots,
    liveLink: safeLiveLink(showcase.liveLink),
    githubRepo: safeGithubRepoUrl(project?.githubRepo),
    completedAt: project?.updatedAt || showcase.publishedAt || null,
    members: publicMembers,
  };
}

export function toOwnerView(showcase, project) {
  if (!showcase) {
    return {
      exists: false,
      checklist: publishChecklist(null, project),
    };
  }

  const screenshots = (Array.isArray(showcase.screenshots) ? showcase.screenshots : []).map(
    (s) => ({
      id: s._id || s.id,
      url: s.url,
      width: s.width || null,
      height: s.height || null,
      alt: s.alt || "",
      caption: s.caption || "",
    })
  );

  return {
    exists: true,
    slug: showcase.slug,
    status: showcase.status,
    title: showcase.title || "",
    tagline: showcase.tagline || "",
    description: showcase.description || "",
    category: showcase.category,
    techStack: Array.isArray(showcase.techStack) ? showcase.techStack : [],
    liveLink: showcase.liveLink || "",
    screenshots,
    publishedAt: showcase.publishedAt || null,
    likeCount: Math.max(0, Number(showcase.likeCount) || 0),
    featured: Boolean(showcase.featured),
    // Never expose hiddenBy or any admin identity to owners.
    ...(showcase.status === "hidden"
      ? {
          moderationHidden: true,
          hiddenReason: showcase.hiddenReason || "",
        }
      : { moderationHidden: false }),
    checklist: publishChecklist(showcase, project),
  };
}
