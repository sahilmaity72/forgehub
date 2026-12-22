import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseDateOnly,
  validateMoveInput,
  validateTaskInput,
} from "../utils/taskValidators.js";

describe("parseDateOnly", () => {
  it("parses a real YYYY-MM-DD date as UTC midnight", () => {
    const parsed = parseDateOnly("2026-12-25");
    assert.ok(parsed instanceof Date);
    assert.equal(parsed.toISOString(), "2026-12-25T00:00:00.000Z");
  });

  it("rejects impossible calendar dates and bad formats", () => {
    assert.equal(parseDateOnly("2026-02-31"), null);
    assert.equal(parseDateOnly("2026-13-01"), null);
    assert.equal(parseDateOnly("25-12-2026"), null);
    assert.equal(parseDateOnly("not-a-date"), null);
  });
});

describe("validateTaskInput", () => {
  it("validates a full task payload and strips disallowed fields", () => {
    const result = validateTaskInput({
      title: "  Build Kanban  ",
      description: "  Add drag and drop  ",
      status: "in-progress",
      priority: "high",
      assignee: "507f1f77bcf86cd799439011",
      dueDate: "2026-12-30",
      project: "fake-project",
      createdBy: "fake-user",
      position: 1,
      completedAt: "2026-01-01",
      _id: "fake-id",
    });

    assert.equal(result.error, undefined);
    assert.equal(result.updates.title, "Build Kanban");
    assert.equal(result.updates.description, "Add drag and drop");
    assert.equal(result.updates.status, "in-progress");
    assert.equal(result.updates.priority, "high");
    assert.equal(result.updates.assignee, "507f1f77bcf86cd799439011");
    assert.equal(result.updates.dueDate.toISOString(), "2026-12-30T00:00:00.000Z");
    assert.equal(result.updates.project, undefined);
    assert.equal(result.updates.createdBy, undefined);
    assert.equal(result.updates.position, undefined);
    assert.equal(result.updates.completedAt, undefined);
    assert.equal(result.updates._id, undefined);
  });

  it("requires title on create but allows omitting it on partial update", () => {
    assert.ok(validateTaskInput({}).error);
    assert.deepEqual(
      validateTaskInput({ priority: "low" }, { isPartial: true }),
      { updates: { priority: "low" } }
    );
  });

  it("rejects invalid lengths, enums, assignee, and dueDate", () => {
    assert.ok(validateTaskInput({ title: "a".repeat(101) }).error);
    assert.ok(validateTaskInput({ title: "Ok", description: "x".repeat(1001) }).error);
    assert.ok(validateTaskInput({ title: "Ok", status: "done" }).error);
    assert.ok(validateTaskInput({ title: "Ok", priority: "urgent" }).error);
    assert.ok(validateTaskInput({ title: "Ok", assignee: "bad-id" }).error);
    assert.ok(validateTaskInput({ title: "Ok", dueDate: "2026-02-31" }).error);
  });

  it("accepts null assignee and null dueDate to clear fields", () => {
    const res = validateTaskInput(
      { assignee: null, dueDate: null },
      { isPartial: true }
    );
    assert.deepEqual(res, { updates: { assignee: null, dueDate: null } });
  });
});

describe("validateMoveInput", () => {
  it("accepts valid status and non-negative integer index", () => {
    assert.deepEqual(validateMoveInput({ status: "completed", index: 0 }), {
      updates: { status: "completed", index: 0 },
    });
  });

  it("rejects invalid status or negative/non-integer index", () => {
    assert.ok(validateMoveInput({ status: "archived", index: 0 }).error);
    assert.ok(validateMoveInput({ status: "todo", index: -1 }).error);
    assert.ok(validateMoveInput({ status: "todo", index: 1.5 }).error);
    assert.ok(validateMoveInput({ status: "todo", index: "0" }).error);
  });
});
