import { TASK_PRIORITIES, TASK_STATUSES } from "./constants.js";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

export function isValidObjectIdString(value) {
  return typeof value === "string" && OBJECT_ID_REGEX.test(value);
}

/**
 * Parse a "YYYY-MM-DD" string into a UTC midnight Date, rejecting impossible
 * calendar dates like "2026-02-31".
 */
export function parseDateOnly(raw) {
  if (typeof raw !== "string") return null;
  const match = DATE_ONLY_REGEX.exec(raw.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

// Allow-list validator: NEVER accepts project, createdBy, position, completedAt, or _id.
export function validateTaskInput(body, { isPartial = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid request body" };
  }

  const updates = {};

  if (!isPartial || hasOwn(body, "title")) {
    const val = typeof body.title === "string" ? body.title.trim() : "";
    if (val.length < 1 || val.length > 100) {
      return { error: "title must be between 1 and 100 characters" };
    }
    updates.title = val;
  }

  if (hasOwn(body, "description")) {
    if (typeof body.description !== "string" || body.description.trim().length > 1000) {
      return { error: "description must be at most 1000 characters" };
    }
    updates.description = body.description.trim();
  }

  if (hasOwn(body, "status")) {
    if (!TASK_STATUSES.includes(body.status)) {
      return { error: `status must be one of: ${TASK_STATUSES.join(", ")}` };
    }
    updates.status = body.status;
  }

  if (hasOwn(body, "priority")) {
    if (!TASK_PRIORITIES.includes(body.priority)) {
      return { error: `priority must be one of: ${TASK_PRIORITIES.join(", ")}` };
    }
    updates.priority = body.priority;
  }

  if (hasOwn(body, "assignee")) {
    if (body.assignee === null || body.assignee === "") {
      updates.assignee = null;
    } else if (isValidObjectIdString(body.assignee)) {
      updates.assignee = body.assignee;
    } else {
      return { error: "assignee must be a valid user ID or null" };
    }
  }

  if (hasOwn(body, "dueDate")) {
    if (body.dueDate === null || body.dueDate === "") {
      updates.dueDate = null;
    } else {
      const parsed = parseDateOnly(body.dueDate);
      if (!parsed) {
        return { error: "dueDate must be a valid YYYY-MM-DD date or null" };
      }
      updates.dueDate = parsed;
    }
  }

  return { updates };
}

export function validateMoveInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid request body" };
  }
  if (!TASK_STATUSES.includes(body.status)) {
    return { error: `status must be one of: ${TASK_STATUSES.join(", ")}` };
  }
  if (
    typeof body.index !== "number" ||
    !Number.isInteger(body.index) ||
    body.index < 0
  ) {
    return { error: "index must be an integer greater than or equal to 0" };
  }
  return { updates: { status: body.status, index: body.index } };
}
