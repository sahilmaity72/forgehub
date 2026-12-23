// Pure moderation policy rules (zero Mongoose, Express, or socket imports).
import { MODERATION_ACTIONS } from "./constants.js";

const ALLOWED_BY_TARGET = Object.freeze({
  showcase: Object.freeze(["none", "hide-showcase"]),
  project: Object.freeze(["none", "delete-project"]),
  user: Object.freeze(["none", "suspend-user"]),
});

// Reject ASCII control chars except newline (\n) and carriage return (\r).
export function hasBadControlChars(text) {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if ((code <= 0x1f && code !== 0x0a && code !== 0x0d) || code === 0x7f) {
      return true;
    }
  }
  return false;
}

export function canSuspend(actor, target) {
  if (!actor || !target) {
    return { ok: false, reason: "Missing actor or target user" };
  }
  if (String(actor._id) === String(target._id)) {
    return { ok: false, reason: "You cannot suspend your own account" };
  }
  if (target.role === "admin") {
    return { ok: false, reason: "Admin accounts cannot be suspended" };
  }
  if (target.status === "suspended") {
    return { ok: false, reason: "User is already suspended" };
  }
  return { ok: true };
}

export function allowedActionsFor(targetType) {
  return Object.hasOwn(ALLOWED_BY_TARGET, targetType)
    ? [...ALLOWED_BY_TARGET[targetType]]
    : [];
}

export function validateResolution({ targetType, action, note, applyToAll } = {}) {
  const allowed = allowedActionsFor(targetType);
  if (allowed.length === 0) {
    return { error: "Invalid report target type" };
  }
  if (
    typeof action !== "string" ||
    !MODERATION_ACTIONS.includes(action) ||
    !allowed.includes(action)
  ) {
    return { error: `Action is not allowed for ${targetType} reports` };
  }

  let cleanNote = "";
  if (note !== undefined && note !== null) {
    if (typeof note !== "string") {
      return { error: "Resolution note must be a string" };
    }
    cleanNote = note.trim();
    if (cleanNote.length > 300) {
      return { error: "Resolution note must be at most 300 characters" };
    }
    if (hasBadControlChars(cleanNote)) {
      return { error: "Resolution note contains invalid characters" };
    }
  }

  return {
    updates: {
      resolution: action === "none" ? "dismissed" : "action-taken",
      actionTaken: action,
      note: cleanNote,
      applyToAll: applyToAll === true,
    },
  };
}
