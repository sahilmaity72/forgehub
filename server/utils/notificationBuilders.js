// Pure notification template builders and safe internal link validator.
// Never includes HTML, emails, or raw chat message text.
import { isValidSlug } from "./slug.js";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export function isSafeInternalLink(link) {
  if (typeof link !== "string") return false;
  if (link.length === 0 || link.length >= 300) return false;
  if (!link.startsWith("/") || link.startsWith("//")) return false;
  if (link.includes("\\") || link.includes("://")) return false;
  // Reject ASCII control characters (0x00-0x1F and 0x7F).
  for (let i = 0; i < link.length; i += 1) {
    const code = link.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return false;
  }
  return true;
}

function truncate(value, max) {
  if (typeof value !== "string") return "";
  const cleaned = value.trim().replace(/\s+/g, " ");
  if (cleaned.length <= max) return cleaned;
  return `${cleaned.slice(0, max - 1).trimEnd()}…`;
}

function hasValidId(id) {
  return typeof id === "string" && OBJECT_ID_REGEX.test(id);
}

export function buildNotification(type, ctx = {}) {
  const actor = truncate(ctx.actorName || "Someone", 60);
  const projectName = truncate(ctx.projectName || "a project", 60);
  const taskTitle = truncate(ctx.taskTitle || "a task", 80);
  const note = truncate(ctx.note || "", 120);
  const projectId = ctx.projectId ? String(ctx.projectId) : "";
  const taskId = ctx.taskId ? String(ctx.taskId) : "";
  const count = Number.isInteger(ctx.count) && ctx.count > 0 ? ctx.count : 1;

  switch (type) {
    case "request:new":
      if (!hasValidId(projectId)) return { error: "projectId is required" };
      return {
        title: "New join request",
        body: `${actor} requested to join ${projectName}.`,
        link: `/projects/${projectId}/requests`,
        data: { projectId },
      };

    case "request:accepted":
      if (!hasValidId(projectId)) return { error: "projectId is required" };
      return {
        title: "Request accepted",
        body: `You're now on the team for ${projectName}.`,
        link: `/projects/${projectId}/workspace`,
        data: { projectId },
      };

    case "request:rejected":
      return {
        title: "Request declined",
        body: note
          ? `Your request to join ${projectName} was declined: ${note}`
          : `Your request to join ${projectName} was declined.`,
        link: "/my-requests",
        data: hasValidId(projectId) ? { projectId } : {},
      };

    case "team:member-joined":
      if (!hasValidId(projectId)) return { error: "projectId is required" };
      return {
        title: "New teammate joined",
        body: `${actor} joined ${projectName}.`,
        link: `/projects/${projectId}/workspace`,
        data: { projectId },
      };

    case "team:removed":
      if (!hasValidId(projectId)) return { error: "projectId is required" };
      return {
        title: "Removed from team",
        body: `You were removed from ${projectName}.`,
        link: `/projects/${projectId}`,
        data: { projectId },
      };

    case "task:assigned":
      if (!hasValidId(projectId)) return { error: "projectId is required" };
      return {
        title: "Task assigned to you",
        body: `${actor} assigned "${taskTitle}" in ${projectName}.`,
        link: `/projects/${projectId}/workspace?tab=tasks`,
        data: hasValidId(taskId) ? { projectId, taskId } : { projectId },
      };

    case "task:due-soon":
      if (!hasValidId(projectId)) return { error: "projectId is required" };
      return {
        title: "Task due soon",
        body: `"${taskTitle}" in ${projectName} is due ${ctx.dueDate || "soon"}.`,
        link: `/projects/${projectId}/workspace?tab=tasks`,
        data: hasValidId(taskId) ? { projectId, taskId } : { projectId },
      };

    case "task:overdue":
      if (!hasValidId(projectId)) return { error: "projectId is required" };
      return {
        title: "Task overdue",
        body: `"${taskTitle}" in ${projectName} is past its due date.`,
        link: `/projects/${projectId}/workspace?tab=tasks`,
        data: hasValidId(taskId) ? { projectId, taskId } : { projectId },
      };

    case "chat:unread":
      if (!hasValidId(projectId)) return { error: "projectId is required" };
      return {
        title: projectName,
        body: count === 1 ? "1 new message" : `${count} new messages`,
        link: `/projects/${projectId}/workspace?tab=chat`,
        data: { projectId, count },
      };

    case "showcase:milestone": {
      const slug = typeof ctx.slug === "string" ? ctx.slug.trim() : "";
      if (!isValidSlug(slug)) return { error: "Valid slug is required" };
      return {
        title: "Showcase milestone",
        body: `Your showcase ${projectName} reached ${count} ${count === 1 ? "like" : "likes"}!`,
        link: `/showcase/${slug}`,
        data: hasValidId(projectId) ? { projectId, count } : { count },
      };
    }

    case "showcase:hidden": {
      if (!hasValidId(projectId)) return { error: "projectId is required" };
      const titleText = truncate(ctx.showcaseTitle || projectName || "Untitled", 60);
      const reason = truncate(ctx.reason || "Policy violation", 160);
      return {
        title: `Your showcase "${titleText}" was hidden by moderators`,
        body: reason,
        link: `/projects/${projectId}`,
        data: { projectId },
      };
    }

    case "showcase:restored": {
      if (!hasValidId(projectId)) return { error: "projectId is required" };
      const titleText = truncate(ctx.showcaseTitle || projectName || "Untitled", 60);
      return {
        title: "Showcase restored",
        body: `Your showcase "${titleText}" was restored by moderators.`,
        link: `/projects/${projectId}`,
        data: { projectId },
      };
    }

    case "report:resolved":
      // Generic message: NEVER reveal the moderation outcome or who handled the report.
      return {
        title: "Report reviewed",
        body: "We reviewed your report. Thank you for helping keep ForgeHub safe.",
        link: "/notifications",
        data: {},
      };

    default:
      return { error: `Unknown notification type: ${String(type)}` };
  }
}
