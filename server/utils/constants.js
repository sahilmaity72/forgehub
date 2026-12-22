// Shared pure constants: validators and tests import from here instead of
// Mongoose models so unit tests never need to load Mongoose.
export const TASK_STATUSES = ["todo", "in-progress", "completed"];
export const TASK_PRIORITIES = ["low", "medium", "high"];
export const SHOWCASE_STATUSES = ["draft", "published", "hidden"];
export const PROJECT_CATEGORIES = [
  "web",
  "mobile",
  "ai-ml",
  "game",
  "data",
  "devtools",
  "iot",
  "other",
];
export const LIKE_MILESTONES = [1, 10, 50, 100];

export const STATUS_ORDER = {
  todo: 0,
  "in-progress": 1,
  completed: 2,
};

export const PRIORITY_ORDER = {
  high: 0,
  medium: 1,
  low: 2,
};

// Return UTC midnight for today so date-only comparisons never drift by timezone.
export function getTodayUtcMidnight() {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
}

export function isTaskOverdue(dueDate, status) {
  if (!dueDate || status === "completed") return false;
  const due = dueDate instanceof Date ? dueDate : new Date(dueDate);
  if (Number.isNaN(due.getTime())) return false;
  return due < getTodayUtcMidnight();
}
