import { Server } from "socket.io";
import { authenticateSocket } from "./auth.js";
import { PresenceTracker } from "./presence.js";
import { registerChatHandlers } from "./chatHandlers.js";
import { userRoom } from "./events.js";

/*
 * SERVER HARDENING NOTES (important interview talking points):
 *
 * 1. Mid-session token expiry:
 *    The JWT is verified ONCE in `authenticateSocket` during the handshake.
 *    If a token expires (or a user is banned) while a socket stays connected,
 *    the socket remains open until it reconnects. To close that gap in
 *    production, store `exp` on `socket.data`, schedule a disconnect timer or
 *    re-verify periodically, and disconnect revoked users on logout/ban.
 *
 * 2. Scaling across multiple server instances:
 *    `presence` and the per-socket `rateLimiter` live in Node memory. If you
 *    run two backend instances behind a load balancer, broadcasts, presence,
 *    and rate limits would not be shared unless you attach the Socket.IO
 *    Redis adapter (and move presence/rate state to Redis).
 *
 * 3. Never trust client-supplied identity:
 *    Every handler reads `socket.data.user.id` (from the verified JWT).
 *    Any `sender`, `userId`, or `role` field sent in an event payload is ignored.
 */

let ioInstance = null;
export const presence = new PresenceTracker();

const LOCAL_DEV_ORIGIN_REGEX = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;

function parseAllowedOrigins() {
  const configured = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (process.env.NODE_ENV !== "production") {
    return [...configured, LOCAL_DEV_ORIGIN_REGEX];
  }

  // Fail closed in production when CLIENT_URL is unset (matches app.js).
  return configured.length > 0 ? configured : [];
}

export function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: parseAllowedOrigins(),
      credentials: false,
    },
    maxHttpBufferSize: 10 * 1024, // 10 KB max per incoming socket message
  });

  ioInstance.use(authenticateSocket);

  ioInstance.on("connection", (socket) => {
    // Join the user's personal room FIRST so live notifications reach every tab.
    socket.join(userRoom(socket.data.user.id));
    registerChatHandlers(ioInstance, socket, presence);
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}
