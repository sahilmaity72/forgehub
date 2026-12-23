// Pure idempotency dedupe-key builders (zero DB or network imports).

export function toHourBucket(now = Date.now()) {
  const d = new Date(now);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const h = String(d.getUTCHours()).padStart(2, "0");
  return `${y}${m}${day}${h}`;
}

export const dedupeKeys = {
  requestNew: (requestId) => `request:new:${String(requestId)}`,
  requestDecision: (requestId) => `request:decision:${String(requestId)}`,
  memberJoined: (projectId, userId) =>
    `team:joined:${String(projectId)}:${String(userId)}`,
  removed: (projectId, userId, hourBucket) =>
    `team:removed:${String(projectId)}:${String(userId)}:${hourBucket}`,
  assigned: (taskId, assigneeId, hourBucket) =>
    `task:assigned:${String(taskId)}:${String(assigneeId)}:${hourBucket}`,
  dueSoon: (taskId, dueDateISO) =>
    `task:due-soon:${String(taskId)}:${String(dueDateISO).slice(0, 10)}`,
  overdue: (taskId) => `task:overdue:${String(taskId)}`,
  chatUnread: (projectId) => `chat:${String(projectId)}`,
  milestone: (showcaseId, count) => `milestone:${String(showcaseId)}:${count}`,
  showcaseHidden: (showcaseId, hiddenAtISO) =>
    `showcase:hidden:${String(showcaseId)}:${String(hiddenAtISO)}`,
  showcaseRestored: (showcaseId, restoredAtISO) =>
    `showcase:restored:${String(showcaseId)}:${String(restoredAtISO)}`,
  reportResolved: (reportId) => `report:resolved:${String(reportId)}`,
};
