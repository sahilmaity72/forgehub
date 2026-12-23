import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildNotification,
  isSafeInternalLink,
} from "../utils/notificationBuilders.js";

const PID = "507f1f77bcf86cd799439011";
const TID = "507f1f77bcf86cd799439012";

describe("isSafeInternalLink", () => {
  it("accepts clean internal paths", () => {
    assert.equal(isSafeInternalLink("/my-requests"), true);
    assert.equal(isSafeInternalLink(`/projects/${PID}/workspace?tab=tasks`), true);
  });

  it("rejects unsafe or external links", () => {
    const bad = [
      "//evil.com",
      "https://example.com",
      "/a\\b",
      "javascript:alert(1)",
      `/ok\nnewline`,
      "/" + "a".repeat(300),
      "",
      null,
    ];
    for (const link of bad) {
      assert.equal(isSafeInternalLink(link), false, `expected false for ${String(link)}`);
    }
  });
});

describe("buildNotification", () => {
  it("builds every notification type cleanly with internal links", () => {
    assert.equal(buildNotification("request:new", { actorName: "Asha", projectId: PID, projectName: "Forge" }).link, `/projects/${PID}/requests`);
    assert.equal(buildNotification("request:accepted", { projectId: PID, projectName: "Forge" }).link, `/projects/${PID}/workspace`);
    assert.equal(buildNotification("request:rejected", { projectId: PID, projectName: "Forge", note: "Full" }).link, "/my-requests");
    assert.equal(buildNotification("team:member-joined", { actorName: "Ravi", projectId: PID, projectName: "Forge" }).link, `/projects/${PID}/workspace`);
    assert.equal(buildNotification("team:removed", { projectId: PID, projectName: "Forge" }).link, `/projects/${PID}`);
    assert.equal(buildNotification("task:assigned", { actorName: "Asha", projectId: PID, projectName: "Forge", taskId: TID, taskTitle: "Fix bug" }).link, `/projects/${PID}/workspace?tab=tasks`);
    assert.equal(buildNotification("task:due-soon", { projectId: PID, projectName: "Forge", taskId: TID, taskTitle: "Fix bug", dueDate: "2026-12-24" }).link, `/projects/${PID}/workspace?tab=tasks`);
    assert.equal(buildNotification("task:overdue", { projectId: PID, projectName: "Forge", taskId: TID, taskTitle: "Fix bug" }).link, `/projects/${PID}/workspace?tab=tasks`);
    assert.equal(buildNotification("chat:unread", { projectId: PID, projectName: "Forge", count: 1 }).body, "1 new message");
    assert.equal(buildNotification("chat:unread", { projectId: PID, projectName: "Forge", count: 4 }).body, "4 new messages");
  });

  it("truncates long user-written text and keeps hostile input as plain text", () => {
    const res = buildNotification("request:rejected", {
      projectId: PID,
      projectName: "P".repeat(90),
      note: `<script>alert(1)</script> ${"n".repeat(150)}`,
    });
    assert.ok(res.body.includes("…"));
    assert.ok(res.body.includes("<script>alert(1)</script>"));
    assert.ok(res.body.length < 300);
  });

  it("returns error for unknown type or missing required projectId", () => {
    assert.ok(buildNotification("made:up", { projectId: PID }).error);
    assert.ok(buildNotification("request:new", {}).error);
    assert.ok(buildNotification("showcase:milestone", { slug: "../bad" }).error);
  });
});
