import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { startTestServer } from "./helpers/testServer.js";

describe("Integration: Collaboration & Tasks", () => {
  let ctx;
  before(async () => { ctx = await startTestServer({ enableRateLimit: false }); });
  beforeEach(async () => { await ctx.resetDb(); });
  after(async () => { await ctx.stop(); });

  it("prevents self-apply, duplicate pending requests, concurrent overfilling, and unassigns tasks on removal", async () => {
    const owner = await ctx.makeUser();
    const u1 = await ctx.makeUser();
    const u2 = await ctx.makeUser();
    const oApi = ctx.api(ctx.tokenFor(owner));
    const api1 = ctx.api(ctx.tokenFor(u1));
    const api2 = ctx.api(ctx.tokenFor(u2));

    const proj = await oApi.post("/api/projects", {
      name: "Tight Team",
      description: "A test project with only two total slots available.",
      category: "web",
      difficulty: "beginner",
      maxTeamSize: 2,
    });
    const pid = proj.body._id;

    assert.equal((await oApi.post(`/api/projects/${pid}/requests`, { message: "Owner" })).status, 409);

    const r1 = await api1.post(`/api/projects/${pid}/requests`, { preferredRole: "frontend" });
    assert.equal(r1.status, 201);
    assert.equal((await api1.post(`/api/projects/${pid}/requests`, { preferredRole: "frontend" })).status, 409);

    const r2 = await api2.post(`/api/projects/${pid}/requests`, { preferredRole: "backend" });
    assert.equal(r2.status, 201);

    // Race both accepts against the 1 remaining slot.
    const [a1, a2] = await Promise.all([
      oApi.patch(`/api/requests/${r1.body._id}/accept`, {}),
      oApi.patch(`/api/requests/${r2.body._id}/accept`, {}),
    ]);
    const statuses = [a1.status, a2.status].sort();
    assert.deepEqual(statuses, [200, 409]);

    const updatedProj = await ctx.models.Project.findById(pid).lean();
    assert.equal(updatedProj.members.length, 2);

    const reqDocs = await ctx.models.CollaborationRequest.find({ project: pid }).lean();
    assert.equal(reqDocs.filter((r) => r.status === "accepted").length, 1);
    assert.equal(reqDocs.filter((r) => r.status === "pending").length, 1);

    // Assign task to the accepted member, then remove them -> task becomes unassigned.
    const accepted = reqDocs.find((r) => r.status === "accepted");
    const task = await oApi.post(`/api/projects/${pid}/tasks`, {
      title: "Member task",
      assignee: String(accepted.applicant),
    });
    assert.equal(task.status, 201);

    const rem = await oApi.delete(`/api/projects/${pid}/team/${accepted.applicant}`);
    assert.equal(rem.status, 200);
    const afterTask = await ctx.models.Task.findById(task.body._id).lean();
    assert.equal(afterTask.assignee, null);
  });

  it("enforces task ordering, member-only assignees, and 300-task limit", async () => {
    const owner = await ctx.makeUser();
    const outsider = await ctx.makeUser();
    const oApi = ctx.api(ctx.tokenFor(owner));

    const proj = await oApi.post("/api/projects", {
      name: "Task Board",
      description: "Testing Kanban task moves and project task limits.",
      category: "devtools",
      difficulty: "intermediate",
      maxTeamSize: 4,
    });
    const pid = proj.body._id;

    assert.equal(
      (await oApi.post(`/api/projects/${pid}/tasks`, { title: "Bad", assignee: String(outsider._id) })).status,
      400
    );

    const t1 = await oApi.post(`/api/projects/${pid}/tasks`, { title: "First" });
    const t2 = await oApi.post(`/api/projects/${pid}/tasks`, { title: "Second" });
    const moved = await oApi.patch(`/api/projects/${pid}/tasks/${t2.body._id}/move`, {
      status: "todo", index: 0,
    });
    assert.equal(moved.status, 200);
    assert.ok(moved.body.task.position < t1.body.position);

    // Bulk-insert up to 300 tasks, then verify the 301st returns 409.
    const filler = Array.from({ length: 298 }, (_, i) => ({
      project: pid,
      title: `Task ${i}`,
      status: "todo",
      createdBy: owner._id,
      position: (i + 3) * 1000,
    }));
    await ctx.models.Task.insertMany(filler);
    const over = await oApi.post(`/api/projects/${pid}/tasks`, { title: "301st task" });
    assert.equal(over.status, 409);
  });
});
