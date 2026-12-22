import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mapGithubFailure } from "../utils/githubErrors.js";

describe("mapGithubFailure", () => {
  it("maps 404, 401, timeout, network, and 5xx errors safely", () => {
    assert.equal(mapGithubFailure({ status: 404 }).code, "NOT_FOUND");
    assert.equal(mapGithubFailure({ status: 404 }).status, 404);

    assert.equal(mapGithubFailure({ status: 401 }).code, "GITHUB_AUTH");
    assert.equal(mapGithubFailure({ status: 401 }).status, 502);

    assert.equal(mapGithubFailure({ timedOut: true }).status, 504);
    assert.equal(mapGithubFailure({ timedOut: true }).code, "UNAVAILABLE");

    assert.equal(mapGithubFailure({ networkError: true }).status, 502);
    assert.equal(mapGithubFailure({ status: 500 }).status, 502);
  });

  it("maps primary rate limits (x-ratelimit-remaining: 0) with clamped retryAfterSec", () => {
    const now = 1_000_000;
    const reset = Math.floor(now / 1000) + 120;
    const mapped = mapGithubFailure({
      status: 403,
      headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(reset) },
      now,
    });
    assert.equal(mapped.status, 503);
    assert.equal(mapped.code, "RATE_LIMITED");
    assert.equal(mapped.retryAfterSec, 120);

    const capped = mapGithubFailure({
      status: 429,
      headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(reset + 99999) },
      now,
    });
    assert.equal(capped.retryAfterSec, 3600);
  });

  it("maps secondary rate limits using retry-after header", () => {
    const mapped = mapGithubFailure({
      status: 429,
      headers: { "retry-after": "45" },
    });
    assert.equal(mapped.status, 503);
    assert.equal(mapped.code, "RATE_LIMITED");
    assert.equal(mapped.retryAfterSec, 45);
  });
});
