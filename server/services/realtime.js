import { EVENTS, projectRoom, userRoom } from "../sockets/events.js";
import { getIO, presence } from "../sockets/index.js";

// Helpers called by REST controllers. Both silently no-op when Socket.IO is
// not initialized (for example inside unit tests or CLI seed scripts).

export function emitToProject(projectId, event, payload) {
  const io = getIO();
  if (!io) return;
  io.to(projectRoom(projectId)).emit(event, payload);
}

export function emitToUser(userId, event, payload) {
  const io = getIO();
  if (!io) return;
  io.to(userRoom(userId)).emit(event, payload);
}

/**
 * Force a removed/departing user's active sockets out of a project room,
 * update presence, and notify those sockets via `room:kicked`.
 */
export async function forceLeaveProject(projectId, userId) {
  const io = getIO();
  if (!io) return;

  const pId = String(projectId);
  const uId = String(userId);
  const room = projectRoom(pId);
  const sockets = await io.in(room).fetchSockets();

  let wentOffline = false;
  for (const remoteSocket of sockets) {
    if (remoteSocket.data?.user?.id !== uId) continue;

    remoteSocket.leave(room);
    remoteSocket.emit(EVENTS.ROOM_KICKED, { projectId: pId });

    const change = presence.removeFromProject(pId, remoteSocket.id);
    if (change?.wentOffline) wentOffline = true;
  }

  if (wentOffline) {
    io.to(room).emit(EVENTS.PRESENCE_UPDATE, {
      projectId: pId,
      online: presence.onlineUsers(pId),
    });
  }
}

/**
 * Notify and disconnect every active socket belonging to a suspended user.
 * Silently no-ops when Socket.IO was never initialized (tests, CLI scripts).
 */
export async function disconnectUser(userId, reason = "") {
  const io = getIO();
  if (!io) return;

  const uId = String(userId);
  const sockets = await io.in(userRoom(uId)).fetchSockets();
  for (const remoteSocket of sockets) {
    remoteSocket.emit(EVENTS.ACCOUNT_SUSPENDED, { reason });
    remoteSocket.disconnect(true);
  }
}
