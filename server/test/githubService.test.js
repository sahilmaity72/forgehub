import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createGithubService } from "../services/githubService.js";
import { createGithubError } from "../utils/githubErrors.js";

function createMemoryStore() {
  const map = new Map();
  return {
    map,
    get: async (key) => map.get(key) || null,
    set: async (key, doc) => {
      map.set(key, { key, ...doc });
    },
  };
}

describe("createGithubService", () => {
  it("stores on miss, returns hit when fresh, and revalidates on 304", async () => {
    let clock = 1_000_000;
    let calls = 0;
    const store = createMemoryStore();
    const client = {
      async getJson() {
        calls += 1;
        if (calls === 1) {
          return { status: 200, data: { login: "octocat", public_repos: 8 }, etag: '"e1"' };
        }
        return { status: 304, etag: '"e1"' };
      },
    };
    const service = createGithubService({
      client,
      store,
      now: () => clock,
      logger: { warn() {} },
    });

    const first = await service.fetchUser("octocat");
    assert.equal(first.meta.cache, "miss");
    assert.equal(first.data.login, "octocat");
    assert.equal(calls, 1);

    const second = await service.fetchUser("octocat");
    assert.equal(second.meta.cache, "hit");
    assert.equal(calls, 1);

    // Advance past 60 min freshness window
    clock += 61 * 60 * 1000;
    const third = await service.fetchUser("octocat");
    assert.equal(third.meta.cache, "revalidated");
    assert.equal(third.data.login, "octocat");
    assert.equal(calls, 2);
  });

  it("caches negative 404 entries and avoids calling GitHub while fresh", async () => {
    let calls = 0;
    const store = createMemoryStore();
    const client = {
      async getJson() {
        calls += 1;
        throw createGithubError({ status: 404, code: "NOT_FOUND", message: "Not found" });
      },
    };
    const service = createGithubService({ client, store, logger: { warn() {} } });

    await assert.rejects(() => service.fetchUser("ghost-user"), (e) => e.code === "NOT_FOUND");
    await assert.rejects(() => service.fetchUser("ghost-user"), (e) => e.code === "NOT_FOUND");
    assert.equal(calls, 1);
  });

  it("serves usable stale data when GitHub fails, and throws when no stale exists", async () => {
    let clock = 1_000_000;
    let shouldFail = false;
    const store = createMemoryStore();
    const client = {
      async getJson() {
        if (shouldFail) {
          throw createGithubError({ status: 503, code: "RATE_LIMITED", message: "Busy" });
        }
        return { status: 200, data: { login: "octocat" }, etag: '"e1"' };
      },
    };
    const service = createGithubService({
      client,
      store,
      now: () => clock,
      logger: { warn() {} },
    });

    await service.fetchUser("octocat");
    clock += 2 * 60 * 60 * 1000; // stale but within 7-day retention
    shouldFail = true;

    const stale = await service.fetchUser("octocat");
    assert.equal(stale.meta.cache, "stale");
    assert.equal(stale.meta.stale, true);

    await assert.rejects(() => service.fetchUser("no-cache-user"), (e) => e.code === "RATE_LIMITED");
  });

  it("deduplicates concurrent in-flight requests for the same key", async () => {
    let calls = 0;
    const store = createMemoryStore();
    const client = {
      async getJson() {
        calls += 1;
        await new Promise((r) => setTimeout(r, 20));
        return { status: 200, data: { login: "octocat" }, etag: '"e1"' };
      },
    };
    const service = createGithubService({ client, store, logger: { warn() {} } });

    const [a, b] = await Promise.all([
      service.fetchUser("octocat"),
      service.fetchUser("octocat"),
    ]);
    assert.equal(calls, 1);
    assert.equal(a.data.login, "octocat");
    assert.equal(b.data.login, "octocat");
  });
});
