import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { runDeadlineScan } from "../jobs/deadlineJob.js";

const PID = "507f1f77bcf86cd799439011";

describe("runDeadlineScan", () => {
  it("creates due-soon and overdue notifications idempotently and skips completed/unassigned", async () => {
    const now = Date.UTC(2026, 11, 23, 12, 0, 0);
    const seenKeys = new Set();
    const calls = [];

    const tasks = [
      { _id: "t1", project: PID, title: "Due today", assignee: "u1", status: "todo", dueDate: "2026-12-23" },
      { _id: "t2", project: PID, title: "Yesterday", assignee: "u1", status: "in-progress", dueDate: "2026-12-22" },
      { _id: "t3", project: PID, title: "Done", assignee: "u1", status: "completed", dueDate: "2026-12-23" },
      { _id: "t4", project: PID, title: "No owner", assignee: null, status: "todo", dueDate: "2026-12-23" },
    ];

    const deps = {
      findTasks: async () => tasks,
      findProjectNames: async () => new Map([[PID, "ForgeHub"]]),
      notifyFn: async (params) => {
        if (seenKeys.has(params.dedupeKey)) return { created: 0 };
        seenKeys.add(params.dedupeKey);
        calls.push(params);
        return { created: 1 };
      },
    };

    const first = await runDeadlineScan(now, deps);
    assert.equal(first.scanned, 4);
    assert.equal(first.created, 2);
    assert.equal(calls[0].type, "task:due-soon");
    assert.equal(calls[1].type, "task:overdue");

    // Second run creates zero duplicates (idempotent!).
    const second = await runDeadlineScan(now, deps);
    assert.equal(second.created, 0);
  });
});
