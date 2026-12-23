// Mirror of server/sockets/events.js so event names stay consistent everywhere.
export const SOCKET_EVENTS = Object.freeze({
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
