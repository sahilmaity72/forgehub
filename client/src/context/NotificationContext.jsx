import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import toast from "react-hot-toast";
import { useAuth } from "./AuthContext";
import { useSocket } from "./SocketContext";
import {
  listNotifications,
  markAllRead as markAllReadApi,
  markRead as markReadApi,
} from "../services/notificationService";
import { SOCKET_EVENTS } from "../utils/socketEvents";

const NotificationContext = createContext(null);
const BELL_LIMIT = 8;

function mergeUnique(existing, incoming) {
  const seen = new Set();
  const result = [];
  for (const item of [...incoming, ...existing]) {
    if (!item?._id) continue;
    const key = String(item._id);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result.slice(0, BELL_LIMIT);
}

export function NotificationProvider({ children }) {
  const { user, token } = useAuth();
  const { socket } = useSocket();

  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadCapped, setUnreadCapped] = useState(false);
  const [loading, setLoading] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const actionCounterRef = useRef(0);
  const hasConnectedOnceRef = useRef(false);
  const itemsRef = useRef(items);
  const unreadCountRef = useRef(unreadCount);
  const unreadCappedRef = useRef(unreadCapped);
  const isAuthenticated = Boolean(user && token);

  useEffect(() => {
    itemsRef.current = items;
    unreadCountRef.current = unreadCount;
    unreadCappedRef.current = unreadCapped;
  }, [items, unreadCount, unreadCapped]);

  const fetchBellSnapshot = useCallback(() => {
    if (!isAuthenticated) return;
    listNotifications({ limit: BELL_LIMIT })
      .then((data) => {
        setItems(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
        setUnreadCapped(Boolean(data.unreadCapped));
      })
      .catch(() => {});
  }, [isAuthenticated]);

  // Initial load on login.
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let isActive = true;
    queueMicrotask(() => {
      if (isActive) setLoading(true);
    });

    listNotifications({ limit: BELL_LIMIT })
      .then((data) => {
        if (!isActive) return;
        setItems(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
        setUnreadCapped(Boolean(data.unreadCapped));
      })
      .catch(() => {})
      .finally(() => {
        if (isActive) setLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [isAuthenticated]);

  // Subscribe to live notification events + refetch on socket reconnect.
  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const handleConnect = () => {
      if (hasConnectedOnceRef.current) {
        // Events missed while offline are NOT replayed — DB is source of truth.
        fetchBellSnapshot();
      }
      hasConnectedOnceRef.current = true;
    };

    const handleNew = (notif) => {
      if (!notif?._id) return;
      const alreadyPresent = itemsRef.current.some(
        (item) => String(item._id) === String(notif._id)
      );
      setItems((prev) => mergeUnique(prev, [notif]));
      // Only increment when truly new so duplicate deliveries cannot drift the badge upward.
      if (!alreadyPresent) {
        setUnreadCount((c) => Math.min(100, c + 1));
      }
      setAnnouncement(`${notif.title}: ${notif.body}`);

      const currentPath = window.location.pathname + window.location.search;
      if (notif.type !== "chat:unread" && notif.link !== currentPath) {
        toast(notif.title, { icon: "🔔" });
      }
    };

    const handleUpdate = (notif) => {
      if (!notif?._id) return;
      setItems((prev) => {
        const exists = prev.some((item) => String(item._id) === String(notif._id));
        if (!exists) return mergeUnique(prev, [notif]);
        return prev.map((item) =>
          String(item._id) === String(notif._id) ? notif : item
        );
      });
    };

    const handleCount = (payload) => {
      if (typeof payload?.unreadCount === "number") {
        setUnreadCount(payload.unreadCount);
        setUnreadCapped(Boolean(payload.unreadCapped));
      }
    };

    // StrictMode mounts effects twice: clean up every listener on unmount.
    socket.on("connect", handleConnect);
    socket.on(SOCKET_EVENTS.NOTIFICATION_NEW, handleNew);
    socket.on(SOCKET_EVENTS.NOTIFICATION_UPDATE, handleUpdate);
    socket.on(SOCKET_EVENTS.NOTIFICATION_COUNT, handleCount);

    if (socket.connected) hasConnectedOnceRef.current = true;

    return () => {
      socket.off("connect", handleConnect);
      socket.off(SOCKET_EVENTS.NOTIFICATION_NEW, handleNew);
      socket.off(SOCKET_EVENTS.NOTIFICATION_UPDATE, handleUpdate);
      socket.off(SOCKET_EVENTS.NOTIFICATION_COUNT, handleCount);
    };
  }, [isAuthenticated, socket, fetchBellSnapshot]);

  // Preserve the active page's title and toggle only the leading "(N) " unread prefix.
  const displayUnread = isAuthenticated ? unreadCount : 0;
  useEffect(() => {
    const baseTitle = document.title.replace(/^\(\d+\+?\)\s+/, "") || "ForgeHub";
    const prefix =
      displayUnread > 0
        ? `(${unreadCapped || displayUnread >= 100 ? "99+" : displayUnread}) `
        : "";
    document.title = `${prefix}${baseTitle}`;
  }, [displayUnread, unreadCapped]);

  const markRead = useCallback(async (id) => {
    const prevItems = itemsRef.current;
    const prevCount = unreadCountRef.current;
    const target = prevItems.find((item) => String(item._id) === String(id));
    const wasUnread = target ? !target.read : true;

    setItems((prev) =>
      prev.map((item) =>
        String(item._id) === String(id) ? { ...item, read: true } : item
      )
    );
    if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1));

    const reqId = ++actionCounterRef.current;
    try {
      const res = await markReadApi(id);
      if (reqId !== actionCounterRef.current) return;
      setUnreadCount(res.unreadCount);
      setUnreadCapped(Boolean(res.unreadCapped));
    } catch (err) {
      if (reqId !== actionCounterRef.current) return;
      setItems(prevItems);
      setUnreadCount(prevCount);
      toast.error(err.normalized?.message || "Could not mark notification as read.");
    }
  }, []);

  const markAllRead = useCallback(async (opts = {}) => {
    const prevItems = itemsRef.current;
    const prevCount = unreadCountRef.current;
    const prevCapped = unreadCappedRef.current;

    setItems((prev) =>
      prev.map((item) => {
        if (opts.projectId && String(item.project) !== String(opts.projectId)) {
          return item;
        }
        if (opts.types && !opts.types.includes(item.type)) return item;
        return { ...item, read: true };
      })
    );
    if (!opts.projectId && !opts.types) {
      setUnreadCount(0);
      setUnreadCapped(false);
    }

    const reqId = ++actionCounterRef.current;
    try {
      const res = await markAllReadApi(opts);
      if (reqId !== actionCounterRef.current) return;
      setUnreadCount(res.unreadCount);
      setUnreadCapped(Boolean(res.unreadCapped));
    } catch (err) {
      if (reqId !== actionCounterRef.current) return;
      setItems(prevItems);
      setUnreadCount(prevCount);
      setUnreadCapped(prevCapped);
      toast.error(err.normalized?.message || "Could not mark notifications as read.");
    }
  }, []);

  const value = {
    items: isAuthenticated ? items : [],
    unreadCount: displayUnread,
    unreadCapped: isAuthenticated ? unreadCapped : false,
    loading: isAuthenticated ? loading : false,
    announcement,
    refresh: fetchBellSnapshot,
    markRead,
    markAllRead,
  };

  return (
    <NotificationContext.Provider value={value}>
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
      {children}
    </NotificationContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used inside a NotificationProvider");
  }
  return context;
}
