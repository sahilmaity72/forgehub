// Pure notification types, categories, and preference helpers.
// Zero Mongoose, Socket.IO, or Express imports.

export const NOTIFICATION_TYPES = Object.freeze([
  "request:new",
  "request:accepted",
  "request:rejected",
  "team:member-joined",
  "team:removed",
  "task:assigned",
  "task:due-soon",
  "task:overdue",
  "chat:unread",
  "showcase:milestone",
  "showcase:hidden",
  "showcase:restored",
  "report:resolved",
]);

export const NOTIFICATION_CATEGORIES = Object.freeze([
  "requests",
  "team",
  "tasks",
  "deadlines",
  "chat",
]);

const TYPE_TO_CATEGORY = Object.freeze({
  "request:new": "requests",
  "request:accepted": "requests",
  "request:rejected": "requests",
  "team:member-joined": "team",
  "team:removed": "team",
  "task:assigned": "tasks",
  "task:due-soon": "deadlines",
  "task:overdue": "deadlines",
  "chat:unread": "chat",
  // Reuse the existing "team" category so preference screens need no schema change.
  "showcase:milestone": "team",
  // "system" is intentionally NOT in NOTIFICATION_CATEGORIES or DEFAULT_PREFERENCES
  // so users can never mute account or moderation notices.
  "showcase:hidden": "system",
  "showcase:restored": "system",
  "report:resolved": "system",
});

export const DEFAULT_PREFERENCES = Object.freeze({
  requests: true,
  team: true,
  tasks: true,
  deadlines: true,
  chat: true,
});

export function typeToCategory(type) {
  return Object.hasOwn(TYPE_TO_CATEGORY, type) ? TYPE_TO_CATEGORY[type] : null;
}

// Missing or non-boolean preferences default to enabled so old user docs keep receiving alerts.
// System notices are always enabled regardless of stored preferences.
export function isEnabled(prefs, type) {
  const category = typeToCategory(type);
  if (!category) return false;
  if (category === "system") return true;
  if (!prefs || typeof prefs !== "object") return true;
  const val = prefs[category];
  return typeof val === "boolean" ? val : true;
}
