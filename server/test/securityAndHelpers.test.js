import { describe, it } from "node:test";
import assert from "node:assert/strict";
import multer from "multer";
import { parsePagination } from "../utils/pagination.js";
import { validateProfileUpdate } from "../utils/validators.js";
import { errorHandler } from "../middleware/errorMiddleware.js";

function createMockRes() {
  return {
    statusCode: 200,
    headersSent: false,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe("parsePagination", () => {
  it("uses defaults page=1, limit=12, skip=0", () => {
    assert.deepEqual(parsePagination({}), { page: 1, limit: 12, skip: 0 });
  });

  it("computes skip accurately and caps limit at 50", () => {
    assert.deepEqual(parsePagination({ page: "3", limit: "10" }), {
      page: 3,
      limit: 10,
      skip: 20,
    });
    assert.deepEqual(parsePagination({ page: "2", limit: "500" }), {
      page: 2,
      limit: 50,
      skip: 50,
    });
  });

  it("safely ignores invalid values and NoSQL operator objects", () => {
    assert.deepEqual(parsePagination({ page: "-5", limit: "abc" }), {
      page: 1,
      limit: 12,
      skip: 0,
    });
    assert.deepEqual(
      parsePagination({ page: { $ne: 1 }, limit: { $gt: 0 } }),
      { page: 1, limit: 12, skip: 0 }
    );
  });
});

describe("validateProfileUpdate", () => {
  it("accepts valid partial profile updates and normalizes tags", () => {
    const res = validateProfileUpdate({
      name: "  Alex Dev  ",
      skills: [" React ", "NODE", "react"],
      experienceLevel: "intermediate",
      availability: "limited",
      githubUsername: "alex-dev",
    });
    assert.equal(res.error, undefined);
    assert.deepEqual(res.updates, {
      name: "Alex Dev",
      skills: ["react", "node"],
      experienceLevel: "intermediate",
      availability: "limited",
      githubUsername: "alex-dev",
    });
  });

  it("prevents mass assignment of role, email, password, avatar, and _id", () => {
    const res = validateProfileUpdate({
      bio: "Hello",
      role: "admin",
      email: "evil@example.com",
      password: "hacked",
      avatar: "https://evil.com/x.png",
      _id: "507f1f77bcf86cd799439011",
    });
    assert.equal(res.error, undefined);
    assert.deepEqual(res.updates, { bio: "Hello" });
  });

  it("rejects invalid fields with clear error messages", () => {
    assert.ok(validateProfileUpdate({ name: "A" }).error);
    assert.ok(validateProfileUpdate({ bio: "x".repeat(501) }).error);
    assert.ok(validateProfileUpdate({ experienceLevel: "expert" }).error);
    assert.ok(validateProfileUpdate({ availability: "maybe" }).error);
    assert.ok(validateProfileUpdate({ githubUsername: "-invalid" }).error);
    assert.ok(
      validateProfileUpdate({
        previousProjects: [{ title: "App", link: "javascript:alert(1)" }],
      }).error
    );
  });
});

describe("errorHandler", () => {
  it("handles malformed JSON SyntaxError with 400", () => {
    const err = new SyntaxError("Unexpected token");
    err.status = 400;
    err.body = "{bad";
    const res = createMockRes();
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, "Invalid JSON payload");
  });

  it("handles MulterError LIMIT_FILE_SIZE with 400", () => {
    const err = new multer.MulterError("LIMIT_FILE_SIZE");
    const res = createMockRes();
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, "File too large (max 2 MB)");
  });

  it("handles Mongoose ValidationError and CastError with 400", () => {
    const valErr = {
      name: "ValidationError",
      errors: { name: { message: "Name is required" } },
    };
    const res1 = createMockRes();
    errorHandler(valErr, {}, res1, () => {});
    assert.equal(res1.statusCode, 400);
    assert.equal(res1.body.message, "Name is required");

    const castErr = { name: "CastError", path: "_id" };
    const res2 = createMockRes();
    errorHandler(castErr, {}, res2, () => {});
    assert.equal(res2.statusCode, 400);
    assert.equal(res2.body.message, "Invalid _id");
  });

  it("handles duplicate key (11000) with 409 and JWT errors with 401", () => {
    const dupErr = { code: 11000, keyPattern: { email: 1 } };
    const res1 = createMockRes();
    errorHandler(dupErr, {}, res1, () => {});
    assert.equal(res1.statusCode, 409);

    const jwtErr = { name: "JsonWebTokenError" };
    const res2 = createMockRes();
    errorHandler(jwtErr, {}, res2, () => {});
    assert.equal(res2.statusCode, 401);

    const expErr = { name: "TokenExpiredError" };
    const res3 = createMockRes();
    errorHandler(expErr, {}, res3, () => {});
    assert.equal(res3.statusCode, 401);
  });

  it("hides stack traces on unexpected 500 errors in production", () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    const prevConsole = console.error;
    console.error = () => {};
    try {
      const res = createMockRes();
      errorHandler(new Error("Secret DB crash"), {}, res, () => {});
      assert.equal(res.statusCode, 500);
      assert.deepEqual(res.body, { message: "Server error" });
    } finally {
      console.error = prevConsole;
      process.env.NODE_ENV = prev;
    }
  });
});
