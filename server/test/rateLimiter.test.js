import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createRateLimiter } from "../sockets/rateLimiter.js";

describe("createRateLimiter", () => {
  it("allows a burst up to capacity and blocks the next call", () => {
    let clock = 1000;
    const limiter = createRateLimiter({
      capacity: 8,
      refillPerSecond: 1,
      now: () => clock,
    });

    for (let i = 0; i < 8; i += 1) {
      assert.equal(limiter.allow(), true, `token ${i + 1} should pass`);
    }
    assert.equal(limiter.allow(), false, "9th token should be blocked");
  });

  it("refills tokens over time", () => {
    let clock = 0;
    const limiter = createRateLimiter({
      capacity: 4,
      refillPerSecond: 1,
      now: () => clock,
    });

    for (let i = 0; i < 4; i += 1) limiter.allow();
    assert.equal(limiter.allow(), false);

    clock += 500;
    assert.equal(limiter.allow(), false);

    clock += 500;
    assert.equal(limiter.allow(), true);
    assert.equal(limiter.allow(), false);
  });

  it("never exceeds capacity after long idle periods", () => {
    let clock = 0;
    const limiter = createRateLimiter({
      capacity: 3,
      refillPerSecond: 2,
      now: () => clock,
    });

    clock += 60_000;
    assert.equal(limiter.allow(), true);
    assert.equal(limiter.allow(), true);
    assert.equal(limiter.allow(), true);
    assert.equal(limiter.allow(), false);
  });
});
