import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import { serializeNotification } from "../services/notificationService.js";
import { emitToUser } from "../services/realtime.js";
import { EVENTS } from "../sockets/events.js";
import {
  validateMarkAllReadBody,
  validateNotificationQuery,
} from "../utils/notificationValidators.js";

const UNREAD_CAP = 100;
const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

async function getCappedUnreadCount(recipientId) {
  const count = await Notification.countDocuments(
    { recipient: recipientId, readAt: null },
    { limit: UNREAD_CAP }
  );
  return {
    unreadCount: count,
    unreadCapped: count >= UNREAD_CAP,
  };
}

function shortenedExpiry(existingExpiresAt) {
  const twoWeeks = new Date(Date.now() + FOURTEEN_DAYS_MS);
  if (!existingExpiresAt) return twoWeeks;
  const existing = new Date(existingExpiresAt);
  return existing < twoWeeks ? existing : twoWeeks;
}

export const listNotifications = async (req, res, next) => {
  try {
    const { limit, before, unread } = validateNotificationQuery(req.query);
    const filter = { recipient: req.user._id };
    if (unread) filter.readAt = null;
    if (before) filter._id = { $lt: before };

    const [docs, unreadInfo] = await Promise.all([
      Notification.find(filter)
        .sort({ _id: -1 })
        .limit(limit + 1)
        .populate("actor", "name avatar")
        .lean(),
      getCappedUnreadCount(req.user._id),
    ]);

    const hasMore = docs.length > limit;
    const sliced = hasMore ? docs.slice(0, limit) : docs;

    return res.status(200).json({
      notifications: sliced.map(serializeNotification),
      unreadCount: unreadInfo.unreadCount,
      unreadCapped: unreadInfo.unreadCapped,
      hasMore,
    });
  } catch (error) {
    return next(error);
  }
};

export const getUnreadCount = async (req, res, next) => {
  try {
    const unreadInfo = await getCappedUnreadCount(req.user._id);
    return res.status(200).json(unreadInfo);
  } catch (error) {
    return next(error);
  }
};

export const markAllRead = async (req, res, next) => {
  try {
    const { projectId, types } = validateMarkAllReadBody(req.body ?? {});
    const now = new Date();
    const twoWeeks = new Date(now.getTime() + FOURTEEN_DAYS_MS);

    const baseFilter = { recipient: req.user._id, readAt: null };
    if (projectId) baseFilter.project = projectId;
    if (types) baseFilter.type = { $in: types };

    // Mark chat:unread separately so we $unset dedupeKey (allowing the next
    // message to create a fresh unread chat notification).
    const chatFilter = { ...baseFilter, type: "chat:unread" };
    const nonChatFilter = types
      ? { ...baseFilter, type: { $in: types.filter((t) => t !== "chat:unread") } }
      : { ...baseFilter, type: { $ne: "chat:unread" } };

    // 1. Shorten expiry to min(existing, now + 14 days) on matching unread rows
    //    using standard operators (avoids Mongoose 9 update-pipeline restrictions).
    await Notification.updateMany(
      { ...baseFilter, expiresAt: { $gt: twoWeeks } },
      { $set: { expiresAt: twoWeeks } }
    );

    // 2. Mark chat:unread read AND $unset dedupeKey so the next message creates a fresh row.
    const updates = [];
    if (!types || types.includes("chat:unread")) {
      updates.push(
        Notification.updateMany(chatFilter, {
          $set: { readAt: now },
          $unset: { dedupeKey: 1 },
        })
      );
    }

    if (!types || types.some((t) => t !== "chat:unread")) {
      updates.push(
        Notification.updateMany(nonChatFilter, {
          $set: { readAt: now },
        })
      );
    }

    await Promise.all(updates);

    const unreadInfo = await getCappedUnreadCount(req.user._id);
    emitToUser(req.user._id, EVENTS.NOTIFICATION_COUNT, unreadInfo);

    return res.status(200).json(unreadInfo);
  } catch (error) {
    return next(error);
  }
};

export const markOneRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Notification not found" });
    }

    // Scope by BOTH _id and recipient so users can never touch another user's row.
    const existing = await Notification.findOne({ _id: id, recipient: req.user._id });
    if (!existing) {
      return res.status(404).json({ message: "Notification not found" });
    }

    if (!existing.readAt) {
      const update = {
        $set: {
          readAt: new Date(),
          expiresAt: shortenedExpiry(existing.expiresAt),
        },
      };
      if (existing.type === "chat:unread") {
        update.$unset = { dedupeKey: 1 };
      }
      await Notification.findOneAndUpdate(
        { _id: id, recipient: req.user._id },
        update
      );
    }

    const unreadInfo = await getCappedUnreadCount(req.user._id);
    emitToUser(req.user._id, EVENTS.NOTIFICATION_COUNT, unreadInfo);

    return res.status(200).json(unreadInfo);
  } catch (error) {
    return next(error);
  }
};

export const deleteNotification = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Notification not found" });
    }

    const deleted = await Notification.findOneAndDelete({
      _id: id,
      recipient: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ message: "Notification not found" });
    }

    const unreadInfo = await getCappedUnreadCount(req.user._id);
    emitToUser(req.user._id, EVENTS.NOTIFICATION_COUNT, unreadInfo);

    return res.status(200).json({ message: "Notification deleted", ...unreadInfo });
  } catch (error) {
    return next(error);
  }
};
