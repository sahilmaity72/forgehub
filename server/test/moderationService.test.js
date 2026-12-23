import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createAuditService } from "../services/auditService.js";
import { MAX_FEATURED } from "../utils/constants.js";

// Set NODE_ENV before importing moderationService because it imports
// projectCascade -> showcaseService -> config/cloudinary.js, which checks NODE_ENV.
process.env.NODE_ENV = "test";
const { createModerationService } = await import("../services/moderationService.js");

function makeFakes() {
  const users = new Map();
  const showcases = new Map();
  const audits = [];
  const notices = [];
  const disconnected = [];
  const errors = [];

  const User = {
    async findById(id) { return users.get(String(id)) || null; },
    async findOneAndUpdate(filter, update) {
      const doc = users.get(String(filter._id));
      if (!doc) return null;
      if (filter.role && doc.role !== filter.role) return null;
      if (filter.status && doc.status !== filter.status) return null;
      Object.assign(doc, update.$set);
      return doc;
    },
  };

  const Showcase = {
    async findById(id) { return showcases.get(String(id)) || null; },
    async countDocuments(filter) {
      return [...showcases.values()].filter((s) => (filter.featured ? s.featured === true : true)).length;
    },
    async findOneAndUpdate(filter, update) {
      const doc = showcases.get(String(filter._id));
      if (!doc) return null;
      if (typeof filter.status === "string" && doc.status !== filter.status) return null;
      if (filter.status?.$in && !filter.status.$in.includes(doc.status)) return null;
      if (filter.featured !== undefined && Boolean(doc.featured) !== filter.featured) return null;

      if (Array.isArray(update)) {
        const stage = update[0].$set;
        for (const [k, v] of Object.entries(stage)) {
          if (v === "$status") doc[k] = doc.status;
          else if (v && v.$ifNull) doc[k] = doc.statusBeforeHide ?? v.$ifNull[1];
          else doc[k] = v;
        }
      } else {
        Object.assign(doc, update.$set);
      }
      return doc;
    },
  };

  const audit = createAuditService({
    AuditLog: { async create(entry) { audits.push(entry); return entry; } },
    logger: { error: (msg) => errors.push(msg) },
  });

  const service = createModerationService({
    User,
    Showcase,
    Project: {},
    notify: { notifyAsync: (payload) => notices.push(payload) },
    audit,
    realtime: { disconnectUser: async (id) => disconnected.push(String(id)) },
    deleteProjectCascade: async () => {},
    now: () => Date.UTC(2026, 11, 23, 12, 0, 0),
  });

  return { users, showcases, audits, notices, disconnected, errors, service };
}

describe("moderationService & auditService", () => {
  it("suspends valid users, disconnects sockets, blocks self/admin/repeat, and logs audit", async () => {
    const f = makeFakes();
    const admin = { _id: "a1", name: "Admin", role: "admin", status: "active" };
    f.users.set("a1", admin);
    f.users.set("a2", { _id: "a2", name: "Admin2", role: "admin", status: "active" });
    f.users.set("u1", { _id: "u1", name: "User1", role: "user", status: "active" });

    await assert.rejects(() => f.service.suspendUser({ actor: admin, targetId: "a1", reason: "nope" }), { statusCode: 409 });
    await assert.rejects(() => f.service.suspendUser({ actor: admin, targetId: "a2", reason: "nope" }), { statusCode: 409 });

    await f.service.suspendUser({ actor: admin, targetId: "u1", reason: "Spam" });
    assert.equal(f.users.get("u1").status, "suspended");
    assert.deepEqual(f.disconnected, ["u1"]);
    assert.equal(f.audits.length, 1);
    assert.equal(f.audits[0].action, "user.suspend");

    await assert.rejects(() => f.service.suspendUser({ actor: admin, targetId: "u1", reason: "Again" }), { statusCode: 409 });
  });

  it("hides showcase preserving statusBeforeHide, clears featured, notifies owner, and restores", async () => {
    const f = makeFakes();
    const admin = { _id: "a1", role: "admin" };
    f.showcases.set("s1", {
      _id: "s1",
      project: "p1",
      owner: "u1",
      title: "Demo",
      slug: "demo-123456",
      status: "published",
      featured: true,
    });

    await f.service.hideShowcase({ actor: admin, showcaseId: "s1", reason: "Copyright" });
    const hidden = f.showcases.get("s1");
    assert.equal(hidden.status, "hidden");
    assert.equal(hidden.statusBeforeHide, "published");
    assert.equal(hidden.featured, false);
    assert.equal(f.notices[0].type, "showcase:hidden");
    assert.equal(f.audits.length, 1);

    await assert.rejects(() => f.service.hideShowcase({ actor: admin, showcaseId: "s1", reason: "Twice" }), { statusCode: 409 });

    await f.service.restoreShowcase({ actor: admin, showcaseId: "s1" });
    assert.equal(f.showcases.get("s1").status, "published");
    assert.equal(f.notices[1].type, "showcase:restored");
    assert.equal(f.audits.length, 2);
  });

  it("enforces MAX_FEATURED cap and survives audit failures without throwing", async () => {
    const f = makeFakes();
    const admin = { _id: "a1", role: "admin" };
    for (let i = 0; i < MAX_FEATURED; i += 1) {
      f.showcases.set(`f${i}`, { _id: `f${i}`, status: "published", featured: true });
    }
    f.showcases.set("extra", { _id: "extra", status: "published", featured: false });

    await assert.rejects(() => f.service.featureShowcase({ actor: admin, showcaseId: "extra" }), { statusCode: 409 });

    const logged = [];
    const failingAudit = createAuditService({
      AuditLog: { async create() { throw new Error("disk full"); } },
      logger: { error: (m) => logged.push(m) },
    });
    const res = await failingAudit.record({ action: "user.suspend", summary: "s", meta: { secret: "x" } });
    assert.equal(res.ok, false);
    assert.equal(logged.length, 1);
    assert.ok(logged[0].includes("user.suspend"));
    assert.equal(logged[0].includes("secret"), false);
  });
});
