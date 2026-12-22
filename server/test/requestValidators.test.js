import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseRequestStatusFilter,
  validateCreateRequest,
  validateDecisionRole,
  validateRejectNote,
  validateRoleUpdate,
} from "../utils/requestValidators.js";

describe("validateCreateRequest", () => {
  it("defaults message to empty string and preferredRole to other", () => {
    const res = validateCreateRequest({});
    assert.deepEqual(res, { updates: { message: "", preferredRole: "other" } });
  });

  it("trims valid message and accepts valid role", () => {
    const res = validateCreateRequest({
      message: "  Love building clean APIs  ",
      preferredRole: "backend",
    });
    assert.deepEqual(res, {
      updates: { message: "Love building clean APIs", preferredRole: "backend" },
    });
  });

  it("rejects message over 500 characters or non-string", () => {
    assert.ok(validateCreateRequest({ message: "a".repeat(501) }).error);
    assert.ok(validateCreateRequest({ message: 123 }).error);
  });

  it("rejects invalid preferredRole", () => {
    assert.ok(validateCreateRequest({ preferredRole: "ceo" }).error);
  });

  it("ignores extra disallowed fields like status or applicant", () => {
    const res = validateCreateRequest({
      message: "Hi",
      status: "accepted",
      applicant: "fake-id",
    });
    assert.deepEqual(res, { updates: { message: "Hi", preferredRole: "other" } });
  });

  it("rejects non-object body", () => {
    assert.ok(validateCreateRequest(null).error);
    assert.ok(validateCreateRequest([]).error);
  });
});

describe("validateDecisionRole", () => {
  it("uses fallback role when omitted", () => {
    assert.deepEqual(validateDecisionRole({}, "frontend"), {
      updates: { role: "frontend" },
    });
  });

  it("accepts valid override role and rejects invalid role", () => {
    assert.deepEqual(validateDecisionRole({ role: "devops" }, "frontend"), {
      updates: { role: "devops" },
    });
    assert.ok(validateDecisionRole({ role: "wizard" }, "frontend").error);
  });
});

describe("validateRejectNote", () => {
  it("defaults empty/missing note and trims valid note", () => {
    assert.deepEqual(validateRejectNote({}), { updates: { note: "" } });
    assert.deepEqual(validateRejectNote({ note: "  Team is full  " }), {
      updates: { note: "Team is full" },
    });
  });

  it("rejects note over 300 characters or non-string", () => {
    assert.ok(validateRejectNote({ note: "x".repeat(301) }).error);
    assert.ok(validateRejectNote({ note: 42 }).error);
  });
});

describe("validateRoleUpdate", () => {
  it("requires a valid team role", () => {
    assert.ok(validateRoleUpdate({}).error);
    assert.ok(validateRoleUpdate({ role: "invalid" }).error);
    assert.deepEqual(validateRoleUpdate({ role: "ui-ux" }), {
      updates: { role: "ui-ux" },
    });
  });
});

describe("parseRequestStatusFilter", () => {
  it("whitelists valid statuses and rejects unknown or non-string values", () => {
    assert.equal(parseRequestStatusFilter("pending"), "pending");
    assert.equal(parseRequestStatusFilter("accepted"), "accepted");
    assert.equal(parseRequestStatusFilter("rejected"), "rejected");
    assert.equal(parseRequestStatusFilter("withdrawn"), "withdrawn");
    assert.equal(parseRequestStatusFilter("deleted"), null);
    assert.equal(parseRequestStatusFilter({ $ne: "pending" }), null);
  });
});
