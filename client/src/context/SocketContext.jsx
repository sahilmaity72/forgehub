import { createContext, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { connectSocket, disconnectSocket, socket } from "../services/socket";
import { SUSPENDED_REASON_KEY } from "../services/api";
import { SOCKET_EVENTS } from "../utils/socketEvents";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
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
      if (err?.message === "Account suspended") {
        disconnectSocket();
        logout();
        navigate("/suspended", { replace: true });
        return;
      }
      if (err?.message === "Authentication failed") {
        disconnectSocket();
        logout();
        return;
      }
      setRawStatus("reconnecting");
    };

    const handleSuspended = (payload) => {
      const reason = payload?.reason || "";
      sessionStorage.setItem(SUSPENDED_REASON_KEY, reason);
      disconnectSocket();
      logout();
      navigate("/suspended", { replace: true, state: { reason } });
    };

    // StrictMode mounts effects twice: clean up every listener on unmount.
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.io.on("reconnect_attempt", handleReconnectAttempt);
    socket.on("connect_error", handleConnectError);
    socket.on(SOCKET_EVENTS.ACCOUNT_SUSPENDED, handleSuspended);

    queueMicrotask(() => {
      if (!socket.connected) setRawStatus("connecting");
    });
    connectSocket(token);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.io.off("reconnect_attempt", handleReconnectAttempt);
      socket.off("connect_error", handleConnectError);
      socket.off(SOCKET_EVENTS.ACCOUNT_SUSPENDED, handleSuspended);
    };
  }, [token, user, logout, navigate]);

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
