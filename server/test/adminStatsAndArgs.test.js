import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createTtlCache,
  fillDailySeries,
  shouldTouchActivity,
  toDayKey,
} from "../utils/stats.js";
import { parseMakeAdminArgs } from "../scripts/makeAdminArgs.js";

describe("stats helpers", () => {
  const fixedNow = Date.UTC(2026, 11, 23, 12, 0, 0); // 2026-12-23 UTC

  it("formats UTC day keys and fills sparse daily series", () => {
    assert.equal(toDayKey(fixedNow), "2026-12-23");

    const empty = fillDailySeries([], 5, fixedNow);
    assert.equal(empty.length, 5);
    assert.equal(empty[0].date, "2026-12-19");
    assert.equal(empty[4].date, "2026-12-23");
    assert.ok(empty.every((d) => d.count === 0));

    const filled = fillDailySeries(
      [
        { date: "2026-12-19", count: 2 },
        { date: "2026-12-19", count: 1 }, // duplicate date summed
        { date: "2026-12-21", count: 4 },
        { date: "2026-12-23", count: 3 },
        { date: "2020-01-01", count: 99 }, // outside window
        { date: "bad-date", count: 5 }, // malformed
      ],
      5,
      fixedNow
    );
    assert.deepEqual(filled, [
      { date: "2026-12-19", count: 3 },
      { date: "2026-12-20", count: 0 },
      { date: "2026-12-21", count: 4 },
      { date: "2026-12-22", count: 0 },
      { date: "2026-12-23", count: 3 },
    ]);
  });

  it("throttles lastActiveAt updates accurately", () => {
    assert.equal(shouldTouchActivity(null, fixedNow), true);
    assert.equal(shouldTouchActivity(fixedNow - 30 * 60 * 1000, fixedNow), false);
    assert.equal(shouldTouchActivity(fixedNow - 60 * 60 * 1000, fixedNow), true);
  });

  it("caches hits, expires by TTL, coalesces concurrent misses, and skips caching errors", async () => {
    let clock = 1000;
    let calls = 0;
    const cache = createTtlCache({ ttlMs: 5000, now: () => clock });

    const [a, b] = await Promise.all([
      cache.getOrCompute("stats", async () => {
        calls += 1;
        await Promise.resolve();
        return { n: calls };
      }),
      cache.getOrCompute("stats", async () => {
        calls += 1;
        return { n: calls };
      }),
    ]);
    assert.equal(calls, 1);
    assert.deepEqual(a, { n: 1 });
    assert.deepEqual(b, { n: 1 });

    clock = 5999;
    const hit = await cache.getOrCompute("stats", async () => {
      calls += 1;
      return { n: calls };
    });
    assert.equal(calls, 1);
    assert.deepEqual(hit, { n: 1 });

    clock = 6001;
    const miss = await cache.getOrCompute("stats", async () => {
      calls += 1;
      return { n: calls };
    });
    assert.equal(calls, 2);
    assert.deepEqual(miss, { n: 2 });

    await assert.rejects(() =>
      cache.getOrCompute("boom", async () => {
        throw new Error("db down");
      })
    );
    const recovered = await cache.getOrCompute("boom", async () => "ok");
    assert.equal(recovered, "ok");
  });
});

describe("parseMakeAdminArgs", () => {
  it("parses valid email, flags, and guards production", () => {
    assert.deepEqual(parseMakeAdminArgs(["Alice@Test.com"], { NODE_ENV: "development" }), {
      email: "alice@test.com",
      revoke: false,
      confirmed: false,
    });
    assert.deepEqual(parseMakeAdminArgs(["a@b.co", "--revoke", "--yes"], { NODE_ENV: "production" }), {
      email: "a@b.co",
      revoke: true,
      confirmed: true,
    });
    assert.ok(parseMakeAdminArgs(["a@b.co"], { NODE_ENV: "production" }).error);
    assert.ok(parseMakeAdminArgs(["not-an-email"], {}).error);
    assert.ok(parseMakeAdminArgs(["a@b.co", "--bogus"], {}).error);
  });
});
