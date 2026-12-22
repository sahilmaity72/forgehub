import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { listMessages } from "../services/messageService";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import { SOCKET_EVENTS } from "../utils/socketEvents";

const PAGE_SIZE = 30;
const ACK_TIMEOUT_MS = 8000;
const TYPING_EXPIRE_MS = 4000;

function generateClientId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `cid-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

// Merge incoming/fetched messages without duplicates (matching both _id and clientId).
function mergeMessages(existing, incoming, prepend = false) {
  const byClientId = new Map();
  const byId = new Set();

  const seed = prepend ? [...incoming, ...existing] : [...existing, ...incoming];
  const result = [];

  for (const msg of seed) {
    const idKey = msg._id && !String(msg._id).startsWith("temp-") ? String(msg._id) : null;
    const cidKey = msg.clientId ? String(msg.clientId) : null;

    if (idKey && byId.has(idKey)) continue;
    if (cidKey && byClientId.has(cidKey)) {
      // Upgrade an optimistic entry with the authoritative server message.
      const prevIdx = byClientId.get(cidKey);
      if (idKey && String(result[prevIdx]._id).startsWith("temp-")) {
        result[prevIdx] = { ...msg, status: "sent" };
        byId.add(idKey);
      }
      continue;
    }

    if (idKey) byId.add(idKey);
    if (cidKey) byClientId.set(cidKey, result.length);
    result.push(msg);
  }

  return result;
}

export function useProjectChat(projectId, active, { manageRoom = true } = {}) {
  const { socket, status } = useSocket();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [onlineIds, setOnlineIds] = useState([]);
  const [typingMap, setTypingMap] = useState({});

  const messagesRef = useRef([]);
  const typingTimersRef = useRef(new Map());
  const hasJoinedOnceRef = useRef(false);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Initial REST history load (latest 30 messages).
  useEffect(() => {
    if (!active) return undefined;
    let isActive = true;

    listMessages(projectId, { limit: PAGE_SIZE })
      .then((data) => {
        if (!isActive) return;
        const incoming = (data.messages || []).map((m) => ({ ...m, status: "sent" }));
        setMessages((prev) => mergeMessages(prev, incoming, true));
        setHasMore(Boolean(data.hasMore));
        setError("");
      })
      .catch((err) => {
        if (!isActive) return;
        setError(
          err.normalized?.message ||
            err.response?.data?.message ||
            "Could not load messages."
        );
      })
      .finally(() => {
        if (isActive) setLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [projectId, active, reloadKey]);

  const catchUpAfterReconnect = useCallback(() => {
    const realMessages = messagesRef.current.filter(
      (m) => m._id && !String(m._id).startsWith("temp-")
    );
    const lastId = realMessages[realMessages.length - 1]?._id;
    if (!lastId) return;

    listMessages(projectId, { after: lastId, limit: 50 })
      .then((data) => {
        const missed = (data.messages || []).map((m) => ({ ...m, status: "sent" }));
        if (missed.length > 0) {
          setMessages((prev) => mergeMessages(prev, missed));
        }
      })
      .catch(() => {});
  }, [projectId]);

  // Join the room while the Chat tab is open; leave on tab switch / unmount.
  useEffect(() => {
    if (!active) return undefined;
    const typingTimers = typingTimersRef.current;

    function joinRoom(isReconnect) {
      socket.emit(SOCKET_EVENTS.ROOM_JOIN, { projectId }, (ack) => {
        if (ack?.ok) {
          setOnlineIds(ack.online || []);
          if (isReconnect) catchUpAfterReconnect();
        }
      });
    }

    const handleConnect = () => {
      const isReconnect = hasJoinedOnceRef.current;
      hasJoinedOnceRef.current = true;
      joinRoom(isReconnect);
    };

    const handleMessageNew = (incoming) => {
      if (String(incoming?.project) !== String(projectId)) return;
      setMessages((prev) => mergeMessages(prev, [{ ...incoming, status: "sent" }]));
    };

    const handlePresence = (payload) => {
      if (String(payload?.projectId) !== String(projectId)) return;
      setOnlineIds(payload.online || []);
    };

    const handleTyping = (payload) => {
      if (String(payload?.projectId) !== String(projectId)) return;
      const typingUserId = payload?.user?._id;
      if (!typingUserId || String(typingUserId) === String(user?._id)) return;

      const existingTimer = typingTimers.get(typingUserId);
      if (existingTimer) clearTimeout(existingTimer);

      if (payload.isTyping) {
        setTypingMap((prev) => ({ ...prev, [typingUserId]: payload.user.name }));
        const timer = setTimeout(() => {
          setTypingMap((prev) => {
            const next = { ...prev };
            delete next[typingUserId];
            return next;
          });
          typingTimers.delete(typingUserId);
        }, TYPING_EXPIRE_MS);
        typingTimers.set(typingUserId, timer);
      } else {
        setTypingMap((prev) => {
          const next = { ...prev };
          delete next[typingUserId];
          return next;
        });
        typingTimers.delete(typingUserId);
      }
    };

    const handleKicked = (payload) => {
      if (String(payload?.projectId) !== String(projectId)) return;
      toast.error("You are no longer a member of this team.");
      navigate(`/projects/${projectId}`, { replace: true });
    };

    const handleReconnectCatchUp = () => {
      if (hasJoinedOnceRef.current) catchUpAfterReconnect();
      hasJoinedOnceRef.current = true;
    };

    if (manageRoom) {
      socket.on("connect", handleConnect);
      if (socket.connected) {
        hasJoinedOnceRef.current = true;
        joinRoom(false);
      }
    } else {
      socket.on("connect", handleReconnectCatchUp);
      if (socket.connected) {
        hasJoinedOnceRef.current = true;
      }
    }
    socket.on(SOCKET_EVENTS.MESSAGE_NEW, handleMessageNew);
    socket.on(SOCKET_EVENTS.PRESENCE_UPDATE, handlePresence);
    socket.on(SOCKET_EVENTS.TYPING, handleTyping);
    socket.on(SOCKET_EVENTS.ROOM_KICKED, handleKicked);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("connect", handleReconnectCatchUp);
      socket.off(SOCKET_EVENTS.MESSAGE_NEW, handleMessageNew);
      socket.off(SOCKET_EVENTS.PRESENCE_UPDATE, handlePresence);
      socket.off(SOCKET_EVENTS.TYPING, handleTyping);
      socket.off(SOCKET_EVENTS.ROOM_KICKED, handleKicked);
      if (manageRoom) {
        socket.emit(SOCKET_EVENTS.ROOM_LEAVE, { projectId });
      }
      for (const timer of typingTimers.values()) clearTimeout(timer);
      typingTimers.clear();
    };
  }, [active, manageRoom, projectId, socket, user?._id, navigate, catchUpAfterReconnect]);

  const emitMessageWithAck = useCallback(
    (text, clientId) => {
      socket
        .timeout(ACK_TIMEOUT_MS)
        .emit(
          SOCKET_EVENTS.MESSAGE_SEND,
          { projectId, text, clientId },
          (err, ack) => {
            if (err || !ack?.ok) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.clientId === clientId
                    ? { ...m, status: "failed", error: ack?.error || "Failed to send" }
                    : m
                )
              );
              if (ack?.error) toast.error(ack.error);
              return;
            }
            const saved = { ...ack.message, status: "sent" };
            setMessages((prev) => mergeMessages(prev, [saved]));
          }
        );
    },
    [projectId, socket]
  );

  const sendMessage = useCallback(
    (rawText) => {
      const text = rawText.trim();
      if (!text || !user) return;
      const clientId = generateClientId();

      const optimistic = {
        _id: `temp-${clientId}`,
        project: projectId,
        text,
        clientId,
        createdAt: new Date().toISOString(),
        status: "sending",
        sender: {
          _id: user._id,
          name: user.name,
          avatar: user.avatar || "",
        },
      };

      setMessages((prev) => [...prev, optimistic]);
      emitMessageWithAck(text, clientId);
    },
    [projectId, user, emitMessageWithAck]
  );

  const retryMessage = useCallback(
    (clientId) => {
      const target = messagesRef.current.find((m) => m.clientId === clientId);
      if (!target) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.clientId === clientId ? { ...m, status: "sending", error: undefined } : m
        )
      );
      emitMessageWithAck(target.text, clientId);
    },
    [emitMessageWithAck]
  );

  const loadOlder = useCallback(async () => {
    const oldestReal = messagesRef.current.find(
      (m) => m._id && !String(m._id).startsWith("temp-")
    );
    if (!oldestReal || loadingOlder || !hasMore) return 0;

    setLoadingOlder(true);
    try {
      const data = await listMessages(projectId, {
        before: oldestReal._id,
        limit: PAGE_SIZE,
      });
      const older = (data.messages || []).map((m) => ({ ...m, status: "sent" }));
      setMessages((prev) => mergeMessages(prev, older, true));
      setHasMore(Boolean(data.hasMore));
      return older.length;
    } catch (err) {
      toast.error(
        err.normalized?.message || "Could not load older messages."
      );
      return 0;
    } finally {
      setLoadingOlder(false);
    }
  }, [projectId, loadingOlder, hasMore]);

  const emitTypingStart = useCallback(() => {
    socket.emit(SOCKET_EVENTS.TYPING_START, { projectId });
  }, [projectId, socket]);

  const emitTypingStop = useCallback(() => {
    socket.emit(SOCKET_EVENTS.TYPING_STOP, { projectId });
  }, [projectId, socket]);

  const reload = useCallback(() => {
    setLoading(true);
    setError("");
    setReloadKey((k) => k + 1);
  }, []);

  return {
    messages,
    hasMore,
    loading,
    loadingOlder,
    error,
    onlineIds,
    typingNames: Object.values(typingMap),
    connectionStatus: status,
    sendMessage,
    retryMessage,
    loadOlder,
    emitTypingStart,
    emitTypingStop,
    reload,
  };
}
