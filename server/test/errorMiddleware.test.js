import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { errorHandler } from "../middleware/errorMiddleware.js";

const origEnv = process.env.NODE_ENV;
const origConsoleError = console.error;

afterEach(() => {
  process.env.NODE_ENV = origEnv;
  console.error = origConsoleError;
});

function makeRes() {
  return {
    headersSent: false,
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(p) { this.body = p; return this; },
  };
}

describe("errorHandler production vs development", () => {
  it("hides 5xx internal error message in production and includes requestId", () => {
    process.env.NODE_ENV = "production";
    const logs = [];
    console.error = (...args) => logs.push(args.join(" "));

    const res = makeRes();
    errorHandler(new Error("secret-sql-detail"), { requestId: "req-12345678" }, res, () => {});
    assert.equal(res.statusCode, 500);
    assert.deepEqual(res.body, { message: "Something went wrong", requestId: "req-12345678" });
    assert.equal(JSON.stringify(res.body).includes("secret-sql-detail"), false);
    assert.equal(logs.length, 1);
    assert.ok(logs[0].includes("req-12345678"));
  });

  it("preserves 4xx messages in production", () => {
    process.env.NODE_ENV = "production";
    const err = new Error("Not allowed by CORS");
    err.statusCode = 403;
    const res = makeRes();
    errorHandler(err, { requestId: "req-87654321" }, res, () => {});
    assert.equal(res.statusCode, 403);
    assert.deepEqual(res.body, { message: "Not allowed by CORS" });
  });
});
