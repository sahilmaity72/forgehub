import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createNotificationService,
  serializeNotification,
} from "../services/notificationService.js";

const PID = "507f1f77bcf86cd799439011";

function createFakeStore() {
  const rows = new Map();
  let seq = 1;
  let raceOnce = false;

  return {
    rows,
    triggerRaceOnce() {
      raceOnce = true;
    },
    async insertMany(docs) {
      const inserted = [];
      for (const d of docs) {
        const key = d.dedupeKey ? `${d.recipient}:${d.dedupeKey}` : `auto:${seq}`;
        if (d.dedupeKey && rows.has(key)) continue;
        const saved = { _id: `n${seq++}`, createdAt: new Date(), ...d };
        rows.set(key, saved);
        inserted.push(saved);
      }
      return inserted;
    },
    async upsertChat(filter, updateOnInc, setOnInsert) {
      if (raceOnce) {
        raceOnce = false;
        const dup = new Error("duplicate");
        dup.code = 11000;
        throw dup;
      }
      const key = `${filter.recipient}:${filter.dedupeKey}`;
      const existing = rows.get(key);
      if (existing) {
        const nextCount = (existing.data?.count || 0) + 1;
        const updated = {
          ...existing,
          ...updateOnInc,
          data: { ...(existing.data || {}), count: nextCount },
        };
        rows.set(key, updated);
        return { value: updated, lastErrorObject: { updatedExisting: true } };
      }
      const created = {
        _id: `n${seq++}`,
        createdAt: new Date(),
        ...setOnInsert,
        data: { count: 1 },
      };
      rows.set(key, created);
      return { value: created, lastErrorObject: { updatedExisting: false } };
    },
    async updateChatBody(id, body) {
      for (const [key, row] of rows.entries()) {
        if (row._id === id) {
          const updated = { ...row, body };
          rows.set(key, updated);
          return updated;
        }
      }
      return null;
    },
  };
}

describe("notificationService", () => {
  it("excludes actor, skips muted categories, ignores duplicates, and emits after write", async () => {
    const store = createFakeStore();
    const emitted = [];
    const service = createNotificationService({
      store,
      getPrefs: async () => new Map([["u2", { tasks: true }], ["u3", { tasks: false }]]),
      emitToUser: (uid, event, payload) => emitted.push({ uid, event, payload }),
      logger: { warn() {} },
    });

    const first = await service.notify({
      recipients: ["u1", "u2", "u3", "u2"],
      actorId: "u1",
      type: "task:assigned",
      projectId: PID,
      dedupeKey: "k1",
      ctx: { actorName: "A", projectId: PID, projectName: "Forge", taskTitle: "Build" },
    });
    assert.equal(first.created, 1);
    assert.equal(emitted.length, 1);
    assert.equal(emitted[0].uid, "u2");

    // Duplicate dedupeKey ignored
    const dup = await service.notify({
      recipients: ["u2"],
      actorId: "u1",
      type: "task:assigned",
      projectId: PID,
      dedupeKey: "k1",
      ctx: { actorName: "A", projectId: PID, projectName: "Forge", taskTitle: "Build" },
    });
    assert.equal(dup.created, 0);
    assert.equal(emitted.length, 1);
  });

  it("never throws when store throws and keeps saved row when emitter throws", async () => {
    const failingService = createNotificationService({
      store: { async insertMany() { throw new Error("DB down"); } },
      getPrefs: async () => new Map(),
      emitToUser: () => {},
      logger: { warn() {} },
    });
    const res = await failingService.notify({
      recipients: ["u2"],
      type: "request:rejected",
      ctx: { projectId: PID, projectName: "Forge" },
    });
    assert.equal(res.created, 0);

    const store = createFakeStore();
    const emitterThrowService = createNotificationService({
      store,
      getPrefs: async () => new Map(),
      emitToUser: () => { throw new Error("Socket boom"); },
      logger: { warn() {} },
    });
    const res2 = await emitterThrowService.notify({
      recipients: ["u2"],
      type: "request:rejected",
      ctx: { projectId: PID, projectName: "Forge" },
    });
    assert.equal(res2.created, 1);
    assert.equal(store.rows.size, 1);
  });

  it("increments chat counter and retries once on 11000 race", async () => {
    const store = createFakeStore();
    const emitted = [];
    const service = createNotificationService({
      store,
      getPrefs: async () => new Map(),
      emitToUser: (uid, event, payload) => emitted.push({ uid, event, payload }),
      logger: { warn() {} },
    });

    store.triggerRaceOnce();
    await service.upsertChatUnread({ recipients: ["u2"], projectId: PID, actorId: "u1", ctx: { projectName: "Forge" } });
    await service.upsertChatUnread({ recipients: ["u2"], projectId: PID, actorId: "u1", ctx: { projectName: "Forge" } });

    assert.equal(store.rows.size, 1);
    assert.equal(emitted[0].event, "notification:new");
    assert.equal(emitted[0].payload.count, 1);
    assert.equal(emitted[1].event, "notification:update");
    assert.equal(emitted[1].payload.count, 2);
    assert.equal(emitted[1].payload.body, "2 new messages");
  });

  it("serializeNotification omits recipient, dedupeKey, and expiresAt", () => {
    const serialized = serializeNotification({
      _id: "n1",
      recipient: "u2",
      dedupeKey: "secret-key",
      expiresAt: new Date(),
      type: "task:assigned",
      title: "Task assigned",
      body: "Hello",
      link: "/my-requests",
      readAt: null,
      createdAt: new Date(),
      project: PID,
      actor: null,
    });
    assert.equal("recipient" in serialized, false);
    assert.equal("dedupeKey" in serialized, false);
    assert.equal("expiresAt" in serialized, false);
    assert.equal(serialized.read, false);
  });
});
