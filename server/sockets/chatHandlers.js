import Project from "../models/Project.js";
import Message from "../models/Message.js";
import {
  isValidObjectIdString,
  validateMessageInput,
} from "../utils/messageValidators.js";
import { createRateLimiter } from "./rateLimiter.js";
import { EVENTS, projectRoom } from "./events.js";
import { upsertChatUnread } from "../services/notificationService.js";

const TYPING_THROTTLE_MS = 1000;

function reply(ack, payload) {
  if (typeof ack === "function") ack(payload);
}

function formatMessage(doc, sender) {
  return {
    _id: doc._id,
    project: doc.project,
    text: doc.text,
    clientId: doc.clientId,
    createdAt: doc.createdAt,
    sender: {
      _id: sender.id,
      name: sender.name,
      avatar: sender.avatar || "",
    },
  };
}

export function registerChatHandlers(io, socket, presence) {
  const user = socket.data.user;
  const messageLimiter = createRateLimiter({ capacity: 8, refillPerSecond: 1 });
  let lastTypingStartAt = 0;

  socket.on(EVENTS.ROOM_JOIN, async (payload, ack) => {
    try {
      const projectId = payload?.projectId;
      if (!isValidObjectIdString(projectId)) {
        return reply(ack, { ok: false, error: "Invalid project ID" });
      }

      // Always verify team membership from the database, never from the payload.
      const project = await Project.findById(projectId)
        .select("owner members")
        .lean();
      if (!project) {
        return reply(ack, { ok: false, error: "Project not found" });
      }

      const isOwner = String(project.owner) === user.id;
      const isMember = (project.members || []).some((m) => String(m) === user.id);
      if (!isOwner && !isMember) {
        return reply(ack, { ok: false, error: "Not a team member" });
      }

      const room = projectRoom(projectId);
      await socket.join(room);
      presence.add(projectId, user.id, socket.id);

      const online = presence.onlineUsers(projectId);
      io.to(room).emit(EVENTS.PRESENCE_UPDATE, { projectId, online });
      return reply(ack, { ok: true, online });
    } catch {
      return reply(ack, { ok: false, error: "Could not join room" });
    }
  });

  socket.on(EVENTS.ROOM_LEAVE, async (payload, ack) => {
    try {
      const projectId = payload?.projectId;
      if (!isValidObjectIdString(projectId)) {
        return reply(ack, { ok: false, error: "Invalid project ID" });
      }

      const room = projectRoom(projectId);
      await socket.leave(room);

      const change = presence.removeFromProject(projectId, socket.id);
      if (change?.wentOffline) {
        io.to(room).emit(EVENTS.PRESENCE_UPDATE, {
          projectId,
          online: presence.onlineUsers(projectId),
        });
      }
      return reply(ack, { ok: true });
    } catch {
      return reply(ack, { ok: false, error: "Could not leave room" });
    }
  });

  socket.on(EVENTS.MESSAGE_SEND, async (payload, ack) => {
    try {
      const { updates, error } = validateMessageInput(payload);
      if (error) return reply(ack, { ok: false, error });

      const room = projectRoom(updates.projectId);
      if (!socket.rooms.has(room)) {
        return reply(ack, { ok: false, error: "Join the project room first" });
      }

      if (!messageLimiter.allow()) {
        return reply(ack, {
          ok: false,
          error: "You are sending messages too quickly",
        });
      }

      let saved;
      let isDuplicate = false;
      try {
        // Save to MongoDB FIRST with sender taken strictly from verified socket.data.user.
        saved = await Message.create({
          project: updates.projectId,
          sender: user.id,
          text: updates.text,
          clientId: updates.clientId,
        });
      } catch (dbErr) {
        if (dbErr?.code === 11000) {
          // Idempotent retry: return the existing message instead of creating a duplicate.
          saved = await Message.findOne({
            project: updates.projectId,
            sender: user.id,
            clientId: updates.clientId,
          }).lean();
          isDuplicate = true;
        } else {
          throw dbErr;
        }
      }

      if (!saved) {
        return reply(ack, { ok: false, error: "Could not save message" });
      }

      const message = formatMessage(saved, user);
      // Only broadcast on initial creation so duplicate retries stay quiet.
      if (!isDuplicate) {
        io.to(room).emit(EVENTS.MESSAGE_NEW, message);

        // Notify project members NOT currently in this chat room (off the ack critical path).
        Project.findById(updates.projectId)
          .select("name owner members")
          .lean()
          .then((proj) => {
            if (!proj) return;
            const onlineSet = new Set(presence.onlineUsers(updates.projectId));
            const allMembers = [proj.owner, ...(proj.members || [])].map(String);
            const recipients = allMembers.filter(
              (memberId) => memberId !== user.id && !onlineSet.has(memberId)
            );
            if (recipients.length === 0) return;
            upsertChatUnread({
              recipients,
              projectId: updates.projectId,
              actorId: user.id,
              ctx: { projectName: proj.name },
            }).catch(() => {});
          })
          .catch(() => {});
      }

      return reply(ack, { ok: true, message });
    } catch {
      return reply(ack, { ok: false, error: "Could not send message" });
    }
  });

  socket.on(EVENTS.TYPING_START, (payload) => {
    try {
      const projectId = payload?.projectId;
      if (!isValidObjectIdString(projectId)) return;
      const room = projectRoom(projectId);
      if (!socket.rooms.has(room)) return;

      const now = Date.now();
      if (now - lastTypingStartAt < TYPING_THROTTLE_MS) return;
      lastTypingStartAt = now;

      socket.to(room).emit(EVENTS.TYPING, {
        projectId,
        user: { _id: user.id, name: user.name },
        isTyping: true,
      });
    } catch {
      // Never let a malformed typing event crash the server.
    }
  });

  socket.on(EVENTS.TYPING_STOP, (payload) => {
    try {
      const projectId = payload?.projectId;
      if (!isValidObjectIdString(projectId)) return;
      const room = projectRoom(projectId);
      if (!socket.rooms.has(room)) return;

      socket.to(room).emit(EVENTS.TYPING, {
        projectId,
        user: { _id: user.id, name: user.name },
        isTyping: false,
      });
    } catch {
      // Ignore malformed typing stop events.
    }
  });

  socket.on("disconnect", () => {
    try {
      const changes = presence.remove(socket.id);
      for (const change of changes) {
        if (change.wentOffline) {
          io.to(projectRoom(change.projectId)).emit(EVENTS.PRESENCE_UPDATE, {
            projectId: change.projectId,
            online: presence.onlineUsers(change.projectId),
          });
        }
      }
    } catch {
      // Disconnect cleanup must never crash the process.
    }
  });
}
