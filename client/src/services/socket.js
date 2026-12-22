import { io } from "socket.io-client";

// Resolve socket origin: VITE_SOCKET_URL -> VITE_API_URL (minus trailing /api) -> localhost:5000.
function resolveSocketUrl() {
  const explicit = import.meta.env.VITE_SOCKET_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");

  const apiUrl = import.meta.env.VITE_API_URL?.trim();
  if (apiUrl) return apiUrl.replace(/\/api\/?$/, "").replace(/\/+$/, "");

  return "http://localhost:5000";
}

// ONE shared socket instance for the entire app, created with autoConnect: false
// so unauthenticated visitors never open a WebSocket connection.
export const socket = io(resolveSocketUrl(), {
  autoConnect: false,
  withCredentials: false,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 8000,
});

export function connectSocket(token) {
  socket.auth = { token };
  if (!socket.connected) {
    socket.connect();
  }
}

export function disconnectSocket() {
  if (socket.connected || socket.active) {
    socket.disconnect();
  }
}
