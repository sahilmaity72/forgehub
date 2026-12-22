import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createEngagementService } from "../services/engagementService.js";
import { createOptionalAuth } from "../middleware/optionalAuth.js";

function createFakeEngagement() {
  const likes = new Set();
  const bookmarks = new Set();
  const counts = new Map([["s1", 0]]);

  const Like = {
    async updateOne(filter) {
      const k = `${filter.showcase}:${filter.user}`;
      if (likes.has(k)) return { upsertedCount: 0 };
      likes.add(k);
      return { upsertedCount: 1 };
    },
    async deleteOne(filter) {
      const k = `${filter.showcase}:${filter.user}`;
      if (!likes.has(k)) return { deletedCount: 0 };
      likes.delete(k);
      return { deletedCount: 1 };
    },
  };

  const Bookmark = {
    async updateOne(filter) {
      bookmarks.add(`${filter.showcase}:${filter.user}`);
      return { upsertedCount: 1 };
    },
    async deleteOne(filter) {
      bookmarks.delete(`${filter.showcase}:${filter.user}`);
      return { deletedCount: 1 };
    },
  };

  const Showcase = {
    async findByIdAndUpdate(id, update) {
      const next = (counts.get(id) || 0) + (update.$inc?.likeCount || 0);
      counts.set(id, next);
      return { likeCount: next };
    },
    async findOneAndUpdate(filter, update) {
      const current = counts.get(filter._id) || 0;
      if (current <= 0) return null;
      const next = current + (update.$inc?.likeCount || 0);
      counts.set(filter._id, next);
      return { likeCount: next };
    },
    async findById(id) {
      return { likeCount: counts.get(id) || 0 };
    },
  };

  return { service: createEngagementService({ Like, Bookmark, Showcase }), counts, bookmarks };
}

describe("engagementService", () => {
  it("makes like and unlike idempotent and never drops below 0", async () => {
    const { service, counts } = createFakeEngagement();

    const u0 = await service.unlike("u1", "s1");
    assert.equal(u0.likeCount, 0);

    const l1 = await service.like("u1", "s1");
    const l2 = await service.like("u1", "s1");
    assert.equal(l1.created, true);
    assert.equal(l2.created, false);
    assert.equal(counts.get("s1"), 1);

    const u1 = await service.unlike("u1", "s1");
    const u2 = await service.unlike("u1", "s1");
    assert.equal(u1.likeCount, 0);
    assert.equal(u2.likeCount, 0);
    assert.equal(counts.get("s1"), 0);
  });

  it("handles bookmark idempotency", async () => {
    const { service, bookmarks } = createFakeEngagement();
    await service.bookmark("u1", "s1");
    await service.bookmark("u1", "s1");
    assert.equal(bookmarks.size, 1);
    await service.unbookmark("u1", "s1");
    assert.equal(bookmarks.size, 0);
  });
});

describe("optionalAuth", () => {
  it("continues with req.user = null for missing or invalid tokens", async () => {
    const mw = createOptionalAuth({
      verify: () => { throw new Error("invalid"); },
      findUser: async () => null,
    });

    const req1 = { headers: {} };
    let called1 = false;
    await mw(req1, {}, () => { called1 = true; });
    assert.equal(called1, true);
    assert.equal(req1.user, null);

    const req2 = { headers: { authorization: "Bearer bad" } };
    let called2 = false;
    await mw(req2, {}, () => { called2 = true; });
    assert.equal(called2, true);
    assert.equal(req2.user, null);
  });

  it("sets req.user when token is valid", async () => {
    const mw = createOptionalAuth({
      verify: () => ({ id: "u1" }),
      findUser: async (id) => ({ _id: id, name: "Asha" }),
    });
    const req = { headers: { authorization: "Bearer good" } };
    await mw(req, {}, () => {});
    assert.equal(req.user.name, "Asha");
  });
});
