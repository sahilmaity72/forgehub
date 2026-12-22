import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildCacheKey,
  isFresh,
  isUsableStale,
  ttlFor,
} from "../utils/githubCachePolicy.js";

describe("githubCachePolicy", () => {
  it("returns configured TTL values", () => {
    assert.equal(ttlFor("user"), 60 * 60 * 1000);
    assert.equal(ttlFor("repos"), 30 * 60 * 1000);
    assert.equal(ttlFor("repo"), 30 * 60 * 1000);
    assert.equal(ttlFor("languages"), 6 * 60 * 60 * 1000);
    assert.equal(ttlFor("notFound"), 5 * 60 * 1000);
  });

  it("builds lowercased safe cache keys and rejects unsafe parts", () => {
    assert.equal(buildCacheKey("User", "OctoCat"), "user:octocat");
    assert.equal(buildCacheKey("repo", "OctoCat", "Hello-World"), "repo:octocat:hello-world");
    assert.throws(() => buildCacheKey("repo", "bad/part"));
    assert.throws(() => buildCacheKey("repo", "a:b"));
  });

  it("evaluates freshness and stale usability at exact boundaries", () => {
    const now = 10_000;
    const freshEntry = { status: 200, data: {}, freshUntil: new Date(10_001), expiresAt: new Date(20_000) };
    const staleEntry = { status: 200, data: {}, freshUntil: new Date(10_000), expiresAt: new Date(10_001) };
    const expiredEntry = { status: 200, data: {}, freshUntil: new Date(5_000), expiresAt: new Date(10_000) };
    const negEntry = { status: 404, data: null, freshUntil: new Date(5_000), expiresAt: new Date(20_000) };

    assert.equal(isFresh(freshEntry, now), true);
    assert.equal(isFresh(staleEntry, now), false);
    assert.equal(isUsableStale(staleEntry, now), true);
    assert.equal(isUsableStale(expiredEntry, now), false);
    assert.equal(isUsableStale(negEntry, now), false);
  });
});
