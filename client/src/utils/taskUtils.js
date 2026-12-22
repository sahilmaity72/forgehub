export const TASK_COLUMNS = [
  { key: "todo", label: "To Do" },
  { key: "in-progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
];

export const TASK_PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

// Due dates are stored as UTC midnight representing a calendar date ("YYYY-MM-DD").
// Formatting or parsing them in local time would shift the date for users in
// UTC+5:30 or negative offsets, so every helper below operates strictly in UTC.
export function toDateInputValue(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDueMeta(isoString, status) {
  if (!isoString) return null;
  const due = new Date(isoString);
  if (Number.isNaN(due.getTime())) return null;

  const now = new Date();
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  const dueUtc = Date.UTC(
    due.getUTCFullYear(),
    due.getUTCMonth(),
    due.getUTCDate()
  );
  const diffDays = Math.round((dueUtc - todayUtc) / (24 * 60 * 60 * 1000));
  const formatted = due.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

  if (status === "completed") {
    return { label: formatted, tone: "muted" };
  }
  if (diffDays < 0) {
    return { label: `Overdue · ${formatted}`, tone: "overdue" };
  }
  if (diffDays === 0) {
    return { label: "Due today", tone: "soon" };
  }
  if (diffDays === 1) {
    return { label: "Due tomorrow", tone: "soon" };
  }
  if (diffDays <= 3) {
    return { label: `Due in ${diffDays}d`, tone: "soon" };
  }
  return { label: formatted, tone: "normal" };
}
