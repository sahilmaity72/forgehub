/**
 * Single source of truth for all ForgeHub Socket.IO event names & contracts.
 *
 * | Event name       | Direction       | Payload                                             | Ack shape                                          |
 * |------------------|-----------------|-----------------------------------------------------|----------------------------------------------------|
 * | room:join        | client -> srv   | { projectId }                                       | { ok: true, online: string[] } | { ok: false, error } |
 * | room:leave       | client -> srv   | { projectId }                                       | { ok: true } | { ok: false, error }                |
 * | message:send     | client -> srv   | { projectId, text, clientId }                       | { ok: true, message } | { ok: false, error }       |
 * | typing:start     | client -> srv   | { projectId }                                       | (none)                                             |
 * | typing:stop      | client -> srv   | { projectId }                                       | (none)                                             |
 * | message:new      | srv -> room     | { _id, project, text, clientId, createdAt, sender } | (none)                                             |
 * | typing           | srv -> others   | { projectId, user: { _id, name }, isTyping }        | (none)                                             |
 * | presence:update  | srv -> room     | { projectId, online: string[] }                     | (none)                                             |
 * | tasks:changed    | srv -> room     | { projectId, actorId }                              | (none)                                             |
 * | team:changed     | srv -> room     | { projectId }                                       | (none)                                             |
 * | room:kicked      | srv -> user     | { projectId }                                       | (none)                                             |
 */

export const EVENTS = Object.freeze({
  // Client -> Server
  ROOM_JOIN: "room:join",
  ROOM_LEAVE: "room:leave",
  MESSAGE_SEND: "message:send",
  TYPING_START: "typing:start",
  TYPING_STOP: "typing:stop",

  // Server -> Client
  MESSAGE_NEW: "message:new",
  TYPING: "typing",
  PRESENCE_UPDATE: "presence:update",
  TASKS_CHANGED: "tasks:changed",
  TEAM_CHANGED: "team:changed",
  ROOM_KICKED: "room:kicked",
  ACCOUNT_SUSPENDED: "account:suspended",
  NOTIFICATION_NEW: "notification:new",
  NOTIFICATION_UPDATE: "notification:update",
  NOTIFICATION_COUNT: "notification:count",
});

// Helper so every room name follows one exact format across handlers and services.
export function projectRoom(projectId) {
  return `project:${String(projectId)}`;
}

export function userRoom(userId) {
  return `user:${String(userId)}`;
}
