import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createGithubClient } from "../services/githubClient.js";

function makeHeaders(obj = {}) {
  const map = new Map(Object.entries(obj).map(([k, v]) => [k.toLowerCase(), v]));
  return { get: (name) => map.get(name.toLowerCase()) ?? null };
}

describe("createGithubClient", () => {
  it("returns data, etag, and rateLimit on 200 and sends Bearer token to api.github.com", async () => {
    let seenHeaders;
    const client = createGithubClient({
      token: "unit-test-placeholder",
      fetchImpl: async (_url, opts) => {
        seenHeaders = opts.headers;
        return {
          status: 200,
          headers: makeHeaders({ etag: '"v1"', "x-ratelimit-remaining": "49", "x-ratelimit-reset": "9999" }),
          json: async () => ({ login: "octocat" }),
        };
      },
    });

    const res = await client.getJson("/users/octocat");
    assert.equal(res.status, 200);
    assert.equal(res.data.login, "octocat");
    assert.equal(res.etag, '"v1"');
    assert.equal(res.rateLimit.remaining, "49");
    assert.equal(seenHeaders.Authorization, "Bearer unit-test-placeholder");
  });

  it("sends If-None-Match and returns 304 without parsing JSON", async () => {
    let seenEtag;
    const client = createGithubClient({
      fetchImpl: async (_url, opts) => {
        seenEtag = opts.headers["If-None-Match"];
        return { status: 304, headers: makeHeaders({ etag: '"v2"' }) };
      },
    });

    const res = await client.getJson("/users/octocat", { etag: '"v1"' });
    assert.equal(seenEtag, '"v1"');
    assert.equal(res.status, 304);
    assert.equal(res.etag, '"v2"');
  });

  it("does NOT send Authorization token when baseUrl host differs from api.github.com", async () => {
    let seenAuth;
    const client = createGithubClient({
      token: "should-not-leak",
      baseUrl: "https://mock.example.com",
      fetchImpl: async (_url, opts) => {
        seenAuth = opts.headers.Authorization;
        return { status: 200, headers: makeHeaders(), json: async () => ({}) };
      },
    });
    await client.getJson("/users/octocat");
    assert.equal(seenAuth, undefined);
  });

  it("refuses hostile paths", async () => {
    const client = createGithubClient({ fetchImpl: async () => assert.fail("fetch should not run") });
    await assert.rejects(() => client.getJson("https://evil.com/x"));
    await assert.rejects(() => client.getJson("/users/../admin"));
    await assert.rejects(() => client.getJson("users/octocat"));
  });

  it("maps 404, 401, rate limits, timeout, and network failures", async () => {
    const make = (fetchImpl, timeoutMs = 50) => createGithubClient({ fetchImpl, timeoutMs });

    await assert.rejects(
      () => make(async () => ({ status: 404, headers: makeHeaders() })).getJson("/users/missing"),
      (err) => err.code === "NOT_FOUND" && err.status === 404
    );
    await assert.rejects(
      () => make(async () => ({ status: 401, headers: makeHeaders() })).getJson("/users/a"),
      (err) => err.code === "GITHUB_AUTH" && err.status === 502
    );
    await assert.rejects(
      () =>
        make(async () => ({
          status: 403,
          headers: makeHeaders({ "x-ratelimit-remaining": "0", "x-ratelimit-reset": "9999999999" }),
        })).getJson("/users/a"),
      (err) => err.code === "RATE_LIMITED" && err.status === 503
    );
    await assert.rejects(
      () =>
        make(async () => ({
          status: 429,
          headers: makeHeaders({ "retry-after": "30" }),
        })).getJson("/users/a"),
      (err) => err.code === "RATE_LIMITED" && err.retryAfterSec === 30
    );
    await assert.rejects(
      () =>
        make(
          (_url, opts) =>
            new Promise((_resolve, reject) => {
              opts.signal.addEventListener("abort", () => {
                const abortErr = new Error("Aborted");
                abortErr.name = "AbortError";
                reject(abortErr);
              });
            }),
          20
        ).getJson("/users/slow"),
      (err) => err.code === "UNAVAILABLE" && err.status === 504
    );
    await assert.rejects(
      () => make(async () => { throw new Error("ECONNRESET"); }).getJson("/users/down"),
      (err) => err.code === "UNAVAILABLE" && err.status === 502
    );
  });
});
