import { createContext, useContext, useEffect, useState } from "react";
import { connectSocket, disconnectSocket, socket } from "../services/socket";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user, token, logout } = useAuth();
  const [rawStatus, setRawStatus] = useState("offline");

  useEffect(() => {
    // Only connect while the user is authenticated.
    if (!token || !user) {
      disconnectSocket();
      return undefined;
    }

    const handleConnect = () => setRawStatus("connected");
    const handleDisconnect = () => setRawStatus("offline");
    const handleReconnectAttempt = () => setRawStatus("reconnecting");
    const handleConnectError = (err) => {
      if (err?.message === "Authentication failed") {
        disconnectSocket();
        logout();
        return;
      }
      setRawStatus("reconnecting");
    };

    // StrictMode mounts effects twice: clean up every listener on unmount.
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.io.on("reconnect_attempt", handleReconnectAttempt);
    socket.on("connect_error", handleConnectError);

    queueMicrotask(() => {
      if (!socket.connected) setRawStatus("connecting");
    });
    connectSocket(token);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.io.off("reconnect_attempt", handleReconnectAttempt);
      socket.off("connect_error", handleConnectError);
    };
  }, [token, user, logout]);

  // Derive "offline" cleanly when logged out instead of calling setState synchronously in effect.
  const status = token && user ? rawStatus : "offline";

  return (
    <SocketContext.Provider value={{ socket, status }}>
      {children}
    </SocketContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used inside a SocketProvider");
  }
  return context;
}
