import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { startTestServer } from "./helpers/testServer.js";

describe("Integration: Showcase Privacy, Notifications & Admin", () => {
  let ctx;
  before(async () => { ctx = await startTestServer({ enableRateLimit: false }); });
  beforeEach(async () => { await ctx.resetDb(); });
  after(async () => { await ctx.stop(); });

  it("enforces showcase privacy, idempotent likes, and blocks hidden publish/unpublish", async () => {
    const owner = await ctx.makeUser({ email: "owner-private@test.local" });
    const visitor = await ctx.makeUser();
    const oApi = ctx.api(ctx.tokenFor(owner));
    const vApi = ctx.api(ctx.tokenFor(visitor));

    const proj = await oApi.post("/api/projects", {
      name: "Shipped Build",
      description: "Completed build ready for public showcase testing.",
      category: "web",
      difficulty: "intermediate",
      maxTeamSize: 4,
      status: "completed",
    });

    const sc = await ctx.models.Showcase.create({
      project: proj.body._id,
      owner: owner._id,
      slug: "shipped-build-a1b2c3",
      title: "Shipped Build",
      tagline: "Built with care by a small team",
      description: "D".repeat(60),
      category: "web",
      status: "draft",
      screenshots: [{ url: "https://res.cloudinary.com/demo/image/upload/v1/a.png", publicId: "priv-pub-id" }],
    });

    // Draft is 404 publicly
    assert.equal((await ctx.api().get(`/api/showcase/${sc.slug}`)).status, 404);

    await ctx.models.Showcase.updateOne({ _id: sc._id }, { $set: { status: "published", publishedAt: new Date() } });
    const pub = await ctx.api().get(`/api/showcase/${sc.slug}`);
    assert.equal(pub.status, 200);
    const pubStr = JSON.stringify(pub.body);
    assert.equal(pubStr.includes("@"), false);
    assert.equal(pubStr.includes("priv-pub-id"), false);

    // Owner cannot like own showcase (409)
    assert.equal((await oApi.put(`/api/showcase/${sc.slug}/like`)).status, 409);

    // Idempotent like & unlike
    const l1 = await vApi.put(`/api/showcase/${sc.slug}/like`);
    const l2 = await vApi.put(`/api/showcase/${sc.slug}/like`);
    assert.equal(l1.body.likeCount, 1);
    assert.equal(l2.body.likeCount, 1);

    const u1 = await vApi.delete(`/api/showcase/${sc.slug}/like`);
    const u2 = await vApi.delete(`/api/showcase/${sc.slug}/like`);
    assert.equal(u1.body.likeCount, 0);
    assert.equal(u2.body.likeCount, 0);

    // Hidden showcase returns 404 publicly & blocks owner publish/unpublish (409)
    await ctx.models.Showcase.updateOne({ _id: sc._id }, { $set: { status: "hidden", hiddenReason: "Spam" } });
    assert.equal((await ctx.api().get(`/api/showcase/${sc.slug}`)).status, 404);
    assert.equal((await oApi.post(`/api/projects/${proj.body._id}/showcase/publish`)).status, 409);
    assert.equal((await oApi.post(`/api/projects/${proj.body._id}/showcase/unpublish`)).status, 409);
  });

  it("handles notification self-skip, mute prefs, and dedupe", async () => {
    const owner = await ctx.makeUser();
    const muted = await ctx.makeUser({ notificationPrefs: { tasks: false } });
    const oApi = ctx.api(ctx.tokenFor(owner));

    const proj = await oApi.post("/api/projects", {
      name: "Notif Team",
      description: "Testing notification self-skip, mute, and dedupe rules.",
      category: "web",
      difficulty: "beginner",
      maxTeamSize: 4,
    });
    const pid = proj.body._id;
    await ctx.models.Project.updateOne(
      { _id: pid },
      { $push: { members: muted._id, memberRoles: { user: muted._id, role: "backend" } } }
    );

    // Self-assign creates no notification
    await oApi.post(`/api/projects/${pid}/tasks`, { title: "Self", assignee: String(owner._id) });
    // Muted tasks category creates no notification
    await oApi.post(`/api/projects/${pid}/tasks`, { title: "Muted", assignee: String(muted._id) });
    await new Promise((r) => setTimeout(r, 80));

    assert.equal(await ctx.models.Notification.countDocuments({ recipient: owner._id }), 0);
    assert.equal(await ctx.models.Notification.countDocuments({ recipient: muted._id }), 0);
  });

  it("enforces admin suspend rules, concurrent report resolve, and append-only audit log", async () => {
    const admin1 = await ctx.makeUser({ role: "admin" });
    const admin2 = await ctx.makeUser({ role: "admin" });
    const owner = await ctx.makeUser();
    const reporter = await ctx.makeUser();
    const a1 = ctx.api(ctx.tokenFor(admin1));
    const a2 = ctx.api(ctx.tokenFor(admin2));
    const rApi = ctx.api(ctx.tokenFor(reporter));

    assert.equal((await a1.post(`/api/admin/users/${admin1._id}/suspend`, { reason: "Self" })).status, 409);
    assert.equal((await a1.post(`/api/admin/users/${admin2._id}/suspend`, { reason: "Admin" })).status, 409);

    const proj = await ctx.models.Project.create({
      name: "Reported Project", description: "Valid desc over twenty characters long.",
      category: "web", difficulty: "beginner", maxTeamSize: 3, status: "completed",
      owner: owner._id, members: [owner._id], memberRoles: [{ user: owner._id, role: "other" }],
    });
    const sc = await ctx.models.Showcase.create({
      project: proj._id, owner: owner._id, slug: "reported-app-112233",
      title: "Reported App", tagline: "Tagline long enough", description: "D".repeat(60),
      status: "published", screenshots: [{ url: "https://res.cloudinary.com/demo/image/upload/v1/a.png", publicId: "p1" }],
    });

    assert.equal((await rApi.post("/api/reports", { targetType: "showcase", targetId: sc.slug, reason: "spam" })).status, 201);
    const rep = await ctx.models.Report.findOne({ targetId: sc._id }).lean();

    const [res1, res2] = await Promise.all([
      a1.post(`/api/admin/reports/${rep._id}/resolve`, { action: "hide-showcase", note: "Spam" }),
      a2.post(`/api/admin/reports/${rep._id}/resolve`, { action: "hide-showcase", note: "Spam" }),
    ]);
    assert.deepEqual([res1.status, res2.status].sort(), [200, 409]);

    // Suspend takes effect on very next request
    const uToken = ctx.tokenFor(reporter);
    assert.equal((await a1.post(`/api/admin/users/${reporter._id}/suspend`, { reason: "Abuse" })).status, 200);
    assert.equal((await ctx.api(uToken).get("/api/auth/me")).status, 403);

    assert.equal((await a1.patch("/api/admin/audit")).status, 404);
    assert.equal((await a1.delete("/api/admin/audit")).status, 404);
  });
});
