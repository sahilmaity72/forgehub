// Shared client notification helpers (mirrors server/utils/notificationBuilders.js).

export function isSafeInternalLink(link) {
  if (typeof link !== "string") return false;
  if (link.length === 0 || link.length >= 300) return false;
  if (!link.startsWith("/") || link.startsWith("//")) return false;
  if (link.includes("\\") || link.includes("://")) return false;
  for (let i = 0; i < link.length; i += 1) {
    const code = link.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return false;
  }
  return true;
}

export function formatRelativeTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export const PREFERENCE_CATEGORIES = [
  {
    key: "requests",
    label: "Join requests",
    description: "New applications to your projects, plus accept or decline updates.",
  },
  {
    key: "team",
    label: "Team changes",
    description: "Alerts when a new teammate joins or you are removed from a team.",
  },
  {
    key: "tasks",
    label: "Task assignments",
    description: "Alerts when a teammate assigns a Kanban task to you.",
  },
  {
    key: "deadlines",
    label: "Task deadlines",
    description: "Reminders for tasks due today, tomorrow, or past due.",
  },
  {
    key: "chat",
    label: "Unread chat messages",
    description: "Summary alerts when teammates message while you're outside the chat room.",
  },
];
