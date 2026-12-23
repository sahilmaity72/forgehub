import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { TEST_PASSWORD, startTestServer } from "./helpers/testServer.js";

describe("Integration: Auth, Authorization, Mass Assignment, IDOR, Input & Rate Limit", () => {
  let ctx;
  before(async () => { ctx = await startTestServer({ enableRateLimit: false }); });
  beforeEach(async () => { await ctx.resetDb(); });
  after(async () => { await ctx.stop(); });

  it("handles register, login, /me, duplicate email, weak password, uniform 401, and NoSQL objects", async () => {
    const guest = ctx.api();
    const reg = await guest.post("/api/auth/register", {
      name: "Alice", email: "alice@test.local", password: TEST_PASSWORD,
    });
    assert.equal(reg.status, 201);
    assert.equal(JSON.stringify(reg.body).includes("password"), false);

    const dup = await guest.post("/api/auth/register", {
      name: "Alice2", email: "alice@test.local", password: TEST_PASSWORD,
    });
    assert.equal(dup.status, 409);

    const weak = await guest.post("/api/auth/register", {
      name: "Bob", email: "bob@test.local", password: "123",
    });
    assert.equal(weak.status, 400);

    const wrongPw = await guest.post("/api/auth/login", { email: "alice@test.local", password: "wrong!" });
    const unknown = await guest.post("/api/auth/login", { email: "nobody@test.local", password: "wrong!" });
    assert.equal(wrongPw.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrongPw.body.message, unknown.body.message);

    const nosqlLogin = await guest.post("/api/auth/login", { email: { $gt: "" }, password: "x" });
    const nosqlReg = await guest.post("/api/auth/register", { name: "X", email: { $ne: "" }, password: TEST_PASSWORD });
    assert.equal(nosqlLogin.status, 400);
    assert.equal(nosqlReg.status, 400);

    const me = await ctx.api(reg.body.token).get("/api/auth/me");
    assert.equal(me.status, 200);
    assert.equal("password" in me.body, false);

    // Deleted user token returns 401
    await ctx.models.User.deleteOne({ _id: reg.body._id });
    assert.equal((await ctx.api(reg.body.token).get("/api/auth/me")).status, 401);
  });

  it("blocks suspended accounts only after checking the password", async () => {
    const u = await ctx.makeUser({ status: "suspended", suspendedReason: "Spam" });
    const badPw = await ctx.api().post("/api/auth/login", { email: u.email, password: "wrong" });
    assert.equal(badPw.status, 401);

    const okPw = await ctx.api().post("/api/auth/login", { email: u.email, password: TEST_PASSWORD });
    assert.equal(okPw.status, 403);
    assert.equal(okPw.body.code, "ACCOUNT_SUSPENDED");

    const prot = await ctx.api(ctx.tokenFor(u)).get("/api/auth/me");
    assert.equal(prot.status, 403);
    assert.equal(prot.body.code, "ACCOUNT_SUSPENDED");
  });

  it("prevents mass assignment, enforces ownership/membership/admin walls, and blocks IDOR", async () => {
    const owner = await ctx.makeUser();
    const other = await ctx.makeUser();
    const oApi = ctx.api(ctx.tokenFor(owner));
    const uApi = ctx.api(ctx.tokenFor(other));

    const patchMe = await uApi.patch("/api/users/me", { role: "admin", email: "hack@test.local", bio: "hi" });
    assert.equal(patchMe.status, 200);
    assert.equal(patchMe.body.role, "user");
    assert.equal(patchMe.body.email, other.email);

    const projA = await oApi.post("/api/projects", {
      _id: "000000000000000000000000",
      name: "Project Alpha",
      description: "A solid test project description with enough characters.",
      category: "web",
      difficulty: "intermediate",
      maxTeamSize: 4,
      owner: other._id,
      members: [other._id],
    });
    assert.equal(projA.status, 201);
    assert.notEqual(String(projA.body._id), "000000000000000000000000");
    assert.equal(String(projA.body.owner._id), String(owner._id));
    assert.deepEqual(projA.body.members.map(String), [String(owner._id)]);

    assert.equal((await uApi.patch(`/api/projects/${projA.body._id}`, { name: "Hijack" })).status, 403);
    assert.equal((await uApi.delete(`/api/projects/${projA.body._id}`)).status, 403);
    assert.equal((await uApi.get(`/api/projects/${projA.body._id}/tasks`)).status, 403);
    assert.equal((await uApi.get(`/api/projects/${projA.body._id}/team`)).status, 403);

    // IDOR: member of project X requesting project Y's task through X's URL -> 404
    const projB = await uApi.post("/api/projects", {
      name: "Project Beta",
      description: "Another valid project description with enough length.",
      category: "data",
      difficulty: "beginner",
      maxTeamSize: 3,
    });
    const taskB = await uApi.post(`/api/projects/${projB.body._id}/tasks`, { title: "Secret B task" });
    const idor = await oApi.patch(`/api/projects/${projA.body._id}/tasks/${taskB.body._id}`, { title: "Steal" });
    assert.equal(idor.status, 404);

    // Guest 401 & normal user 403 across admin routes
    for (const route of ["/api/admin/stats", "/api/admin/users", "/api/admin/reports", "/api/admin/showcases", "/api/admin/projects", "/api/admin/audit"]) {
      assert.equal((await ctx.api().get(route)).status, 401);
      assert.equal((await uApi.get(route)).status, 403);
    }
  });

  it("clamps queries, ignores NoSQL filters, rejects bad ObjectIds & >100kb bodies", async () => {
    const u = await ctx.makeUser();
    const api = ctx.api(ctx.tokenFor(u));

    const res = await api.get("/api/projects?category[$ne]=web&limit=9999");
    assert.equal(res.status, 200);
    assert.equal(res.body.limit, 50);

    assert.equal((await api.get("/api/projects/not-an-objectid")).status, 400);
    const big = await api.post("/api/projects", JSON.stringify({ name: "a".repeat(120 * 1024) }));
    assert.ok(big.status === 413 || big.status === 400);

    assert.equal((await ctx.api().get("/api/health")).status, 200);
    assert.equal((await ctx.api().get("/api/health/ready")).status, 200);
  });
});

describe("Integration: Auth rate limiter", () => {
  let rlCtx;
  before(async () => { rlCtx = await startTestServer({ enableRateLimit: true }); });
  after(async () => { await rlCtx.stop(); });

  it("returns 429 after exceeding login rate limit (20 / 15m)", async () => {
    const guest = rlCtx.api();
    let hit429 = false;
    for (let i = 0; i < 25; i += 1) {
      const r = await guest.post("/api/auth/login", { email: "x@test.local", password: "wrong" });
      if (r.status === 429) { hit429 = true; break; }
    }
    assert.equal(hit429, true);
  });
});
