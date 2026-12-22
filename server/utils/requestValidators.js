import { TEAM_ROLES } from "../models/Project.js";

const REQUEST_STATUSES = ["pending", "accepted", "rejected", "withdrawn"];

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

export function validateCreateRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid request body" };
  }

  const updates = { message: "", preferredRole: "other" };

  if (hasOwn(body, "message")) {
    if (typeof body.message !== "string") {
      return { error: "message must be a string" };
    }
    const trimmed = body.message.trim();
    if (trimmed.length > 500) {
      return { error: "message must be at most 500 characters" };
    }
    updates.message = trimmed;
  }

  if (hasOwn(body, "preferredRole")) {
    if (!TEAM_ROLES.includes(body.preferredRole)) {
      return {
        error: `preferredRole must be one of: ${TEAM_ROLES.join(", ")}`,
      };
    }
    updates.preferredRole = body.preferredRole;
  }

  return { updates };
}

export function validateDecisionRole(body, fallbackRole = "other") {
  if (!body || typeof body !== "object" || !hasOwn(body, "role")) {
    return { updates: { role: fallbackRole } };
  }
  if (!TEAM_ROLES.includes(body.role)) {
    return { error: `role must be one of: ${TEAM_ROLES.join(", ")}` };
  }
  return { updates: { role: body.role } };
}

export function validateRejectNote(body) {
  if (!body || typeof body !== "object" || !hasOwn(body, "note")) {
    return { updates: { note: "" } };
  }
  if (typeof body.note !== "string") {
    return { error: "note must be a string" };
  }
  const trimmed = body.note.trim();
  if (trimmed.length > 300) {
    return { error: "note must be at most 300 characters" };
  }
  return { updates: { note: trimmed } };
}

export function validateRoleUpdate(body) {
  if (!body || typeof body !== "object" || !hasOwn(body, "role")) {
    return { error: "role is required" };
  }
  if (!TEAM_ROLES.includes(body.role)) {
    return { error: `role must be one of: ${TEAM_ROLES.join(", ")}` };
  }
  return { updates: { role: body.role } };
}

export function parseRequestStatusFilter(raw) {
  if (typeof raw !== "string") return null;
  return REQUEST_STATUSES.includes(raw) ? raw : null;
}
