import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isEnabled, typeToCategory } from "../utils/notificationTypes.js";
import { dedupeKeys, toHourBucket } from "../utils/dedupeKeys.js";
import { classifyDeadline, deadlineWindow } from "../utils/deadlineRules.js";
import {
  validateNotificationQuery,
  validatePreferences,
} from "../utils/notificationValidators.js";

describe("notificationTypes & dedupeKeys", () => {
  it("maps types to categories and treats missing/non-boolean prefs as enabled", () => {
    assert.equal(typeToCategory("task:assigned"), "tasks");
    assert.equal(typeToCategory("chat:unread"), "chat");
    assert.equal(typeToCategory("unknown"), null);

    assert.equal(isEnabled({}, "task:assigned"), true);
    assert.equal(isEnabled({ tasks: "no" }, "task:assigned"), true);
    assert.equal(isEnabled({ tasks: false }, "task:assigned"), false);
    assert.equal(isEnabled({ tasks: false }, "unknown"), false);
  });

  it("builds deterministic dedupe keys and UTC hour buckets", () => {
    const fixed = Date.UTC(2026, 11, 23, 9, 45, 0);
    assert.equal(toHourBucket(fixed), "2026122309");
    assert.equal(dedupeKeys.requestNew("r1"), "request:new:r1");
    assert.equal(dedupeKeys.requestDecision("r1"), "request:decision:r1");
    assert.equal(dedupeKeys.memberJoined("p1", "u1"), "team:joined:p1:u1");
    assert.equal(dedupeKeys.removed("p1", "u1", "2026122309"), "team:removed:p1:u1:2026122309");
    assert.equal(dedupeKeys.assigned("t1", "u1", "2026122309"), "task:assigned:t1:u1:2026122309");
    assert.equal(dedupeKeys.dueSoon("t1", "2026-12-24T00:00:00Z"), "task:due-soon:t1:2026-12-24");
    assert.equal(dedupeKeys.overdue("t1"), "task:overdue:t1");
    assert.equal(dedupeKeys.chatUnread("p1"), "chat:p1");
  });
});

describe("deadlineRules", () => {
  const now = Date.UTC(2026, 11, 23, 12, 0, 0); // 2026-12-23 UTC
  const base = { status: "todo", assignee: "u1" };

  it("classifies every deadline boundary accurately", () => {
    assert.equal(classifyDeadline({ ...base, dueDate: "2026-12-23" }, now), "due-soon"); // today
    assert.equal(classifyDeadline({ ...base, dueDate: "2026-12-24" }, now), "due-soon"); // tomorrow
    assert.equal(classifyDeadline({ ...base, dueDate: "2026-12-25" }, now), null); // in 2 days
    assert.equal(classifyDeadline({ ...base, dueDate: "2026-12-22" }, now), "overdue"); // yesterday
    assert.equal(classifyDeadline({ ...base, dueDate: "2026-12-16" }, now), "overdue"); // 7 days ago
    assert.equal(classifyDeadline({ ...base, dueDate: "2026-12-15" }, now), null); // 8 days ago
    assert.equal(classifyDeadline({ ...base, status: "completed", dueDate: "2026-12-23" }, now), null);
    assert.equal(classifyDeadline({ status: "todo", assignee: null, dueDate: "2026-12-23" }, now), null);
  });

  it("exposes aligned window dates", () => {
    const w = deadlineWindow(now);
    assert.equal(w.today.toISOString(), "2026-12-23T00:00:00.000Z");
    assert.equal(w.overdueFrom.toISOString(), "2026-12-16T00:00:00.000Z");
    assert.equal(w.dueSoonUntil.toISOString(), "2026-12-25T00:00:00.000Z");
  });
});

describe("notificationValidators", () => {
  it("validates list query parameters safely", () => {
    assert.deepEqual(validateNotificationQuery({}), { limit: 20, before: undefined, unread: false });
    assert.deepEqual(
      validateNotificationQuery({ limit: "999", before: "507f1f77bcf86cd799439011", unread: "true" }),
      { limit: 50, before: "507f1f77bcf86cd799439011", unread: true }
    );
    assert.deepEqual(
      validateNotificationQuery({ limit: "abc", before: "bad-id", unread: "yes" }),
      { limit: 20, before: undefined, unread: false }
    );
  });

  it("validates preferences with allow-list", () => {
    assert.deepEqual(validatePreferences({ tasks: false, extra: true }), {
      updates: { tasks: false },
    });
    assert.ok(validatePreferences({ tasks: "false" }).error);
    assert.ok(validatePreferences({ unknown: true }).error);
    assert.ok(validatePreferences(null).error);
  });
});
