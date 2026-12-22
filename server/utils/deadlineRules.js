// Pure deadline classification helpers (UTC date-only comparisons).
const DAY_MS = 24 * 60 * 60 * 1000;

function utcMidnight(input) {
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/**
 * Return the UTC date boundaries used by both the DB query and classifyDeadline
 * so the deadline job and rule helper never disagree.
 */
export function deadlineWindow(now = Date.now()) {
  const today = utcMidnight(now);
  return {
    overdueFrom: new Date(today.getTime() - 7 * DAY_MS),
    today,
    // End of tomorrow (exclusive upper bound = day after tomorrow at 00:00 UTC).
    dueSoonUntil: new Date(today.getTime() + 2 * DAY_MS),
  };
}

export function classifyDeadline({ dueDate, status, assignee } = {}, now = Date.now()) {
  if (!dueDate || !assignee || status === "completed") return null;

  const due = utcMidnight(dueDate);
  if (!due) return null;

  const { overdueFrom, today, dueSoonUntil } = deadlineWindow(now);
  const dueMs = due.getTime();

  if (dueMs >= today.getTime() && dueMs < dueSoonUntil.getTime()) {
    return "due-soon";
  }

  if (dueMs < today.getTime() && dueMs >= overdueFrom.getTime()) {
    return "overdue";
  }

  return null;
}
