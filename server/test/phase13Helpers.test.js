import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateEnv } from "../config/envSchema.js";
import { redactHeaders, redactUrl } from "../utils/redact.js";
import { makeRequestId, sanitizeRequestId } from "../utils/requestId.js";

const GOOD_SECRET = "9xK2mP7qL4vN8bR1wT5yZ3cF6hJ0dG9a";

describe("validateEnv", () => {
  it("accepts a valid production config with all or no Cloudinary vars", () => {
    const res1 = validateEnv(
      {
        MONGO_URI: "mongodb+srv://u:p@cluster.example.net/db",
        JWT_SECRET: GOOD_SECRET,
        CLIENT_URL: "https://forgehub.app,http://localhost:5173",
        TRUST_PROXY: "1",
      },
      { production: true }
    );
    assert.deepEqual(res1, { errors: [], warnings: [] });

    const res2 = validateEnv(
      {
        MONGO_URI: "mongodb://127.0.0.1:27017/forgehub",
        JWT_SECRET: GOOD_SECRET,
        CLIENT_URL: "https://forgehub.app",
        CLOUDINARY_CLOUD_NAME: "demo",
        CLOUDINARY_API_KEY: "12345",
        CLOUDINARY_API_SECRET: "abcde",
      },
      { production: true }
    );
    assert.deepEqual(res2, { errors: [], warnings: [] });
  });

  it("reports warnings in dev and errors in prod without echoing secret values", () => {
    const badEnv = {
      MONGO_URI: "http://super-private-db-value",
      JWT_SECRET: "short-placeholder-change-me",
      CLIENT_URL: "https://forgehub.app/with-path",
      TRUST_PROXY: "9",
      CLOUDINARY_CLOUD_NAME: "only-one",
    };

    const dev = validateEnv(badEnv, { production: false });
    assert.equal(dev.errors.length, 0);
    assert.equal(dev.warnings.length, 5);

    const prod = validateEnv(badEnv, { production: true });
    assert.equal(prod.warnings.length, 0);
    assert.equal(prod.errors.length, 5);

    const joined = prod.errors.join(" ");
    assert.equal(joined.includes("super-private-db-value"), false);
    assert.equal(joined.includes("short-placeholder-change-me"), false);
    assert.equal(joined.includes("only-one"), false);
  });

  it("rejects repeated-char secrets, missing prod CLIENT_URL, and bad TRUST_PROXY", () => {
    const repeated = validateEnv(
      { MONGO_URI: "mongodb://localhost/a", JWT_SECRET: "a".repeat(40), CLIENT_URL: "" },
      { production: true }
    );
    assert.ok(repeated.errors.some((e) => e.includes("JWT_SECRET")));
    assert.ok(repeated.errors.some((e) => e.includes("CLIENT_URL")));

    const badProxy = validateEnv(
      { MONGO_URI: "mongodb://localhost/a", JWT_SECRET: GOOD_SECRET, CLIENT_URL: "https://a.io", TRUST_PROXY: "-1" },
      { production: true }
    );
    assert.ok(badProxy.errors.some((e) => e.includes("TRUST_PROXY")));
  });
});

describe("redact helpers & requestId", () => {
  it("strips query strings and redacts sensitive headers", () => {
    assert.equal(redactUrl("/api/users?token=abc&foo=bar"), "/api/users");
    assert.equal(redactUrl("/api/showcase#section"), "/api/showcase");
    assert.equal(redactUrl(null), "");

    const clean = redactHeaders({
      Authorization: "Bearer secret",
      cookie: "sid=123",
      "X-Cron-Secret": "cron",
      "x-api-key": "key",
      "content-type": "application/json",
    });
    assert.equal(clean.Authorization, "[redacted]");
    assert.equal(clean.cookie, "[redacted]");
    assert.equal(clean["X-Cron-Secret"], "[redacted]");
    assert.equal(clean["x-api-key"], "[redacted]");
    assert.equal(clean["content-type"], "application/json");
  });

  it("generates and sanitizes request IDs safely", () => {
    assert.equal(makeRequestId(() => "deadbeef12345678"), "deadbeef12345678");
    assert.equal(sanitizeRequestId("req-12345678"), "req-12345678");
    assert.equal(sanitizeRequestId("short"), null);
    assert.equal(sanitizeRequestId("bad\nheader\r1234"), null);
    assert.equal(sanitizeRequestId("a".repeat(65)), null);
    assert.equal(sanitizeRequestId({ toString: () => "req-12345678" }), null);
  });
});
