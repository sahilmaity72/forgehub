import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { TEST_PASSWORD, startTestServer } from "./helpers/testServer.js";
import { createExpiringToken } from "../../utils/tokenUtils.js";

describe("Integration: Phase 2 Auth, Recovery, Sessions & Enhanced Profiles", () => {
  let ctx;
  before(async () => { ctx = await startTestServer({ enableRateLimit: false }); });
  beforeEach(async () => { await ctx.resetDb(); });
  after(async () => { await ctx.stop(); });

  it("registers with username, prevents duplicate username, and supports email or username login", async () => {
    const guest = ctx.api();
    const r1 = await guest.post("/api/auth/register", {
      name: "Asha Rao",
      username: "asha_dev",
      email: "asha@test.local",
      password: TEST_PASSWORD,
    });
    assert.equal(r1.status, 201);
    assert.equal(r1.body.username, "asha_dev");

    const dup = await guest.post("/api/auth/register", {
      name: "Asha Two",
      username: "asha_dev",
      email: "asha2@test.local",
      password: TEST_PASSWORD,
    });
    assert.equal(dup.status, 409);

    const byUsername = await guest.post("/api/auth/login", {
      identifier: "asha_dev",
      password: TEST_PASSWORD,
    });
    assert.equal(byUsername.status, 200);
    assert.ok(byUsername.body.token);

    const byEmail = await guest.post("/api/auth/login", {
      email: "asha@test.local",
      password: TEST_PASSWORD,
    });
    assert.equal(byEmail.status, 200);
  });

  it("verifies email tokens, resets passwords, and invalidates old tokens via tokenVersion", async () => {
    const u = await ctx.makeUser({ email: "verify@test.local" });
    const oldToken = ctx.tokenFor(u);

    const verify = createExpiringToken({ ttlMs: 60_000 });
    await ctx.models.User.updateOne(
      { _id: u._id },
      { $set: { emailVerificationTokenHash: verify.tokenHash, emailVerificationExpiresAt: verify.expiresAt } }
    );
    assert.equal((await ctx.api().post("/api/auth/verify-email", { token: verify.token })).status, 200);
    const afterVerify = await ctx.models.User.findById(u._id).lean();
    assert.equal(afterVerify.emailVerified, true);

    // Forgot password returns generic 200 for unknown emails (no enumeration)
    const unknownForgot = await ctx.api().post("/api/auth/forgot-password", { email: "nope@test.local" });
    assert.equal(unknownForgot.status, 200);

    const reset = createExpiringToken({ ttlMs: 60_000 });
    await ctx.models.User.updateOne(
      { _id: u._id },
      { $set: { passwordResetTokenHash: reset.tokenHash, passwordResetExpiresAt: reset.expiresAt } }
    );
    const rstRes = await ctx.api().post("/api/auth/reset-password", {
      token: reset.token,
      password: "NewPassword456!",
    });
    assert.equal(rstRes.status, 200);

    // Old token issued before reset must now be 401
    assert.equal((await ctx.api(oldToken).get("/api/auth/me")).status, 401);
    // Reusing the same reset token must fail with 400
    assert.equal((await ctx.api().post("/api/auth/reset-password", { token: reset.token, password: "AnotherPassword789!" })).status, 400);
    // Login with new password works
    const loginNew = await ctx.api().post("/api/auth/login", { email: "verify@test.local", password: "NewPassword456!" });
    assert.equal(loginNew.status, 200);

    // Logout-all revokes the new token too
    assert.equal((await ctx.api(loginNew.body.token).post("/api/users/me/logout-all")).status, 200);
    assert.equal((await ctx.api(loginNew.body.token).get("/api/auth/me")).status, 401);
  });

  it("enforces privacy controls on /api/users/u/:username and handles account deletion safely", async () => {
    const u = await ctx.makeUser({ username: "priv_dev", email: "priv@test.local" });
    const viewer = await ctx.makeUser();
    const uApi = ctx.api(ctx.tokenFor(u));
    const vApi = ctx.api(ctx.tokenFor(viewer));

    const updated = await uApi.patch("/api/users/me", {
      headline: "Backend engineer",
      location: "Secret City",
      portfolioUrl: "https://priv.dev",
      leetcodeUsername: "priv_lc",
      skillDetails: [{ name: "Go", category: "language", level: "advanced", years: 3 }],
      privacy: { showLocation: false, showSocials: false },
    });
    assert.equal(updated.status, 200);
    assert.deepEqual(updated.body.skills, ["go"]);
    assert.ok(updated.body.profileCompleteness.percent > 0);

    const pub = await vApi.get("/api/users/u/priv_dev");
    assert.equal(pub.status, 200);
    assert.equal(pub.body.location, "");
    assert.equal(pub.body.portfolioUrl, "");
    assert.equal(pub.body.leetcodeUsername, "");
    assert.equal("email" in pub.body, false);

    // Account deletion requires password + typed "DELETE"
    assert.equal((await uApi.delete("/api/users/me", { currentPassword: TEST_PASSWORD, confirm: "NO" })).status, 400);
    assert.equal((await uApi.delete("/api/users/me", { currentPassword: "wrong", confirm: "DELETE" })).status, 401);
    assert.equal((await uApi.delete("/api/users/me", { currentPassword: TEST_PASSWORD, confirm: "DELETE" })).status, 200);
    assert.equal(await ctx.models.User.findById(u._id), null);
  });
});
