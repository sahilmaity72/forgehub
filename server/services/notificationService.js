import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { buildNotification } from "../utils/notificationBuilders.js";
import { isEnabled } from "../utils/notificationTypes.js";
import { dedupeKeys } from "../utils/dedupeKeys.js";
import { emitToUser as defaultEmitToUser } from "./realtime.js";
import { EVENTS } from "../sockets/events.js";

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

export function serializeNotification(doc) {
  if (!doc) return null;
  const actorObj =
    doc.actor && typeof doc.actor === "object" && doc.actor._id
      ? {
          _id: doc.actor._id,
          name: doc.actor.name || "Someone",
          avatar: doc.actor.avatar || "",
        }
      : null;

  const result = {
    _id: doc._id,
    type: doc.type,
    title: doc.title,
    body: doc.body || "",
    link: doc.link,
    read: Boolean(doc.readAt),
    createdAt: doc.createdAt,
    project: doc.project || null,
    actor: actorObj,
  };

  if (typeof doc.data?.count === "number") {
    result.count = doc.data.count;
  }

  // Never expose recipient, dedupeKey, or expiresAt to clients.
  return result;
}

const mongoStore = {
  async insertMany(docs) {
    const inserted = await Notification.insertMany(docs, { ordered: false });
    return inserted;
  },
  async upsertChat(filter, updateOnInc, setOnInsert) {
    return Notification.findOneAndUpdate(
      filter,
      {
        $inc: { "data.count": 1 },
        $set: updateOnInc,
        $setOnInsert: setOnInsert,
      },
      { upsert: true, returnDocument: "after", includeResultMetadata: true }
    );
  },
  async updateChatBody(id, body) {
    return Notification.findByIdAndUpdate(id, { $set: { body } }, { returnDocument: "after" }).lean();
  },
};

async function mongoGetPrefs(userIds) {
  const users = await User.find({ _id: { $in: userIds } })
    .select("notificationPrefs")
    .lean();
  const map = new Map();
  for (const u of users) {
    map.set(String(u._id), u.notificationPrefs || null);
  }
  return map;
}

function safeEmit(emitter, userId, event, payload, logger, type) {
  try {
    emitter(userId, event, payload);
  } catch (err) {
    logger.warn?.(`Notification emit failed (${type}): ${err?.message || "error"}`);
  }
}

export function createNotificationService({
  store = mongoStore,
  emitToUser = defaultEmitToUser,
  getPrefs = mongoGetPrefs,
  now = Date.now,
  logger = console,
} = {}) {
  async function notify({ recipients, type, ctx, actorId = null, projectId = null, dedupeKey } = {}) {
    try {
      const actorStr = actorId ? String(actorId) : null;
      const uniqueIds = Array.from(
        new Set((Array.isArray(recipients) ? recipients : []).filter(Boolean).map(String))
      ).filter((id) => id !== actorStr);

      if (uniqueIds.length === 0) return { created: 0 };

      const prefsMap = await getPrefs(uniqueIds);
      const allowedIds = uniqueIds.filter((id) => isEnabled(prefsMap.get(id), type));
      if (allowedIds.length === 0) return { created: 0 };

      const built = buildNotification(type, ctx);
      if (built.error) {
        logger.warn?.(`Notification skipped (${type}): ${built.error}`);
        return { created: 0 };
      }

      const expiresAt = new Date(now() + NINETY_DAYS_MS);
      const docs = allowedIds.map((recipient) => ({
        recipient,
        type,
        title: built.title,
        body: built.body,
        link: built.link,
        actor: actorId || null,
        project: projectId || null,
        data: built.data || {},
        readAt: null,
        ...(dedupeKey ? { dedupeKey } : {}),
        expiresAt,
      }));

      let createdDocs = [];
      try {
        createdDocs = await store.insertMany(docs);
      } catch (err) {
        // With ordered: false, MongoDB inserts non-duplicate rows and reports duplicates in writeErrors.
        if (err?.insertedDocs) {
          createdDocs = err.insertedDocs;
        } else if (err?.code === 11000) {
          return { created: 0 };
        } else {
          throw err;
        }
      }

      for (const doc of createdDocs) {
        safeEmit(emitToUser, doc.recipient, EVENTS.NOTIFICATION_NEW, serializeNotification(doc), logger, type);
      }
      return { created: createdDocs.length };
    } catch (err) {
      logger.warn?.(`Notification failed (${type}): ${err?.message || "error"}`);
      return { created: 0 };
    }
  }

  function notifyAsync(params) {
    notify(params).catch(() => {});
  }

  async function upsertChatUnread({ recipients, projectId, actorId = null, ctx = {} } = {}) {
    try {
      const actorStr = actorId ? String(actorId) : null;
      const uniqueIds = Array.from(
        new Set((Array.isArray(recipients) ? recipients : []).filter(Boolean).map(String))
      ).filter((id) => id !== actorStr);

      if (uniqueIds.length === 0) return { updated: 0 };

      const prefsMap = await getPrefs(uniqueIds);
      const allowedIds = uniqueIds.filter((id) => isEnabled(prefsMap.get(id), "chat:unread"));
      if (allowedIds.length === 0) return { updated: 0 };

      const key = dedupeKeys.chatUnread(projectId);
      let updatedCount = 0;

      for (const recipient of allowedIds) {
        const template = buildNotification("chat:unread", { ...ctx, projectId, count: 1 });
        if (template.error) continue;

        const filter = { recipient, dedupeKey: key };
        const updateOnInc = { updatedAt: new Date(now()), readAt: null };
        const setOnInsert = {
          recipient,
          type: "chat:unread",
          title: template.title,
          body: template.body,
          link: template.link,
          actor: actorId || null,
          project: projectId,
          dedupeKey: key,
          expiresAt: new Date(now() + NINETY_DAYS_MS),
        };

        // Unique partial index { recipient, dedupeKey } guarantees two concurrent writers
        // never create two unread chat rows; if one races on insert (11000), retry once.
        let res;
        try {
          res = await store.upsertChat(filter, updateOnInc, setOnInsert);
        } catch (err) {
          if (err?.code === 11000) {
            res = await store.upsertChat(filter, updateOnInc, setOnInsert);
          } else {
            throw err;
          }
        }

        const doc = res?.value || res;
        if (!doc) continue;

        const count = doc.data?.count || 1;
        const body = count === 1 ? "1 new message" : `${count} new messages`;
        const finalDoc = doc.body !== body ? (await store.updateChatBody(doc._id, body)) || { ...doc, body } : doc;
        const event = res?.lastErrorObject?.updatedExisting ? EVENTS.NOTIFICATION_UPDATE : EVENTS.NOTIFICATION_NEW;

        safeEmit(emitToUser, recipient, event, serializeNotification(finalDoc), logger, "chat:unread");
        updatedCount += 1;
      }

      return { updated: updatedCount };
    } catch (err) {
      logger.warn?.(`Notification failed (chat:unread): ${err?.message || "error"}`);
      return { updated: 0 };
    }
  }

  return { notify, notifyMany: notify, notifyAsync, upsertChatUnread, serialize: serializeNotification };
}

const defaultService = createNotificationService();
export const { notify, notifyMany, notifyAsync, upsertChatUnread, serialize } = defaultService;
