import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_TYPES,
} from "./notificationTypes.js";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

export function validateNotificationQuery(query = {}) {
  const rawLimit = Number.parseInt(String(query.limit ?? ""), 10);
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(50, rawLimit) : 20;

  let before;
  if (typeof query.before === "string" && OBJECT_ID_REGEX.test(query.before)) {
    before = query.before;
  }

  const unread = query.unread === "true";

  return { limit, before, unread };
}

// Allow-list validator for notification category preferences.
export function validatePreferences(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid request body" };
  }

  const updates = {};
  for (const key of NOTIFICATION_CATEGORIES) {
    if (!hasOwn(body, key)) continue;
    if (typeof body[key] !== "boolean") {
      return { error: `${key} must be a boolean` };
    }
    updates[key] = body[key];
  }

  if (Object.keys(updates).length === 0) {
    return { error: "Provide at least one valid preference category" };
  }

  return { updates };
}

export function validateMarkAllReadBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { projectId: undefined, types: undefined };
  }

  const projectId =
    typeof body.projectId === "string" && OBJECT_ID_REGEX.test(body.projectId)
      ? body.projectId
      : undefined;

  let types;
  if (Array.isArray(body.types)) {
    const valid = body.types.filter(
      (t) => typeof t === "string" && NOTIFICATION_TYPES.includes(t)
    );
    if (valid.length > 0) types = valid;
  }

  return { projectId, types };
}
