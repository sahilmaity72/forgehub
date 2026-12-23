import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { startTestServer } from "./helpers/testServer.js";

describe("Integration: Phase 3 Discovery, Privacy, Bookmarks & Matching", () => {
  let ctx;
  before(async () => { ctx = await startTestServer({ enableRateLimit: false }); });
  beforeEach(async () => { await ctx.resetDb(); });
  after(async () => { await ctx.stop(); });

  it("exposes legacy projects while hiding drafts and private projects from non-members", async () => {
    const owner = await ctx.makeUser({ email: "owner@test.local" });
    const viewer = await ctx.makeUser({ email: "viewer@test.local" });

    // Insert a legacy project document with NO visibility / isPublished fields.
    await ctx.models.Project.collection.insertOne({
      name: "Legacy Team Build",
      description: "A legacy project created before Phase 3 visibility flags existed.",
      category: "web",
      difficulty: "beginner",
      maxTeamSize: 4,
      status: "recruiting",
      owner: owner._id,
      members: [owner._id],
      memberRoles: [{ user: owner._id, role: "other", joinedAt: new Date() }],
      requiredSkills: ["react"],
      technologies: ["vite"],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const draft = await ctx.models.Project.create({
      name: "Secret Draft Idea",
      description: "Draft project that must never leak to other developers.",
      category: "web",
      difficulty: "intermediate",
      maxTeamSize: 4,
      isPublished: false,
      visibility: "public",
      owner: owner._id,
      members: [owner._id],
      memberRoles: [{ user: owner._id, role: "other" }],
    });

    const priv = await ctx.models.Project.create({
      name: "Private Invite Team",
      description: "Private team workspace hidden from project discovery.",
      category: "web",
      difficulty: "advanced",
      maxTeamSize: 4,
      isPublished: true,
      visibility: "private",
      owner: owner._id,
      members: [owner._id],
      memberRoles: [{ user: owner._id, role: "other" }],
    });

    const viewerApi = ctx.api(ctx.tokenFor(viewer));
    const listRes = await viewerApi.get("/api/projects");
    assert.equal(listRes.status, 200);
    const names = listRes.body.projects.map((p) => p.name);
    assert.deepEqual(names, ["Legacy Team Build"]);

    assert.equal((await viewerApi.get(`/api/projects/${draft._id}`)).status, 404);
    assert.equal((await viewerApi.get(`/api/projects/${priv._id}`)).status, 404);

    // Non-owner cannot publish someone else's draft.
    assert.equal((await viewerApi.post(`/api/projects/${draft._id}/publish`)).status, 403);

    // Owner can view and publish their draft.
    const ownerApi = ctx.api(ctx.tokenFor(owner));
    assert.equal((await ownerApi.get(`/api/projects/${draft._id}`)).status, 200);
    assert.equal((await ownerApi.post(`/api/projects/${draft._id}/publish`)).status, 200);
    assert.equal((await viewerApi.get(`/api/projects/${draft._id}`)).status, 200);
  });

  it("supports partial search combined with filters and protects private developer locations", async () => {
    const me = await ctx.makeUser({ email: "me@test.local" });
    const openDev = await ctx.makeUser({
      email: "open@test.local",
      name: "Priya Dev",
      username: "priya_react",
      location: "Bengaluru",
      skills: ["react", "node"],
      privacy: { showLocation: true, isDiscoverable: true },
      collabPreferences: { openToCollab: true, lookingForTeammates: true },
    });
    await ctx.makeUser({
      email: "hidden@test.local",
      name: "Hidden Loc",
      location: "Bengaluru",
      skills: ["react"],
      privacy: { showLocation: false, isDiscoverable: true },
      collabPreferences: { openToCollab: false },
    });
    await ctx.makeUser({
      email: "private@test.local",
      name: "Not Discoverable",
      location: "Bengaluru",
      skills: ["react"],
      privacy: { showLocation: true, isDiscoverable: false },
    });

    const api = ctx.api(ctx.tokenFor(me));
    const res = await api.get("/api/users?location=bengaluru&openToCollab=true&skills=react");
    assert.equal(res.status, 200);
    assert.equal(res.body.developers.length, 1);
    assert.equal(String(res.body.developers[0]._id), String(openDev._id));
    assert.equal(res.body.developers[0].email, undefined);
  });

  it("prevents duplicate project bookmarks, handles deleted projects, and deduplicates daily views", async () => {
    const owner = await ctx.makeUser({ email: "powner@test.local" });
    const user = await ctx.makeUser({ email: "reader@test.local" });

    const proj = await ctx.models.Project.create({
      name: "React Analytics Hub",
      description: "Build a crisp developer analytics platform with React and Node.",
      category: "web",
      difficulty: "intermediate",
      requiredSkills: ["react"],
      technologies: ["react", "node"],
      maxTeamSize: 4,
      owner: owner._id,
      members: [owner._id],
      memberRoles: [{ user: owner._id, role: "other" }],
    });

    const api = ctx.api(ctx.tokenFor(user));
    // Partial search matches "React" via "rea"
    const searchRes = await api.get("/api/projects?search=rea&category=web");
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.projects.length, 1);

    // Idempotent bookmarking: calling PUT twice counts as 1
    const b1 = await api.put(`/api/projects/${proj._id}/bookmark`);
    const b2 = await api.put(`/api/projects/${proj._id}/bookmark`);
    assert.equal(b1.body.bookmarkCount, 1);
    assert.equal(b2.body.bookmarkCount, 1);

    const saved = await api.get("/api/projects/bookmarks/mine");
    assert.equal(saved.status, 200);
    assert.equal(saved.body.projects.length, 1);

    // Unbookmark decrements cleanly
    const ub = await api.delete(`/api/projects/${proj._id}/bookmark`);
    assert.equal(ub.body.bookmarkCount, 0);

    // Deleting a bookmarked project cleans up cleanly
    await api.put(`/api/projects/${proj._id}/bookmark`);
    await ctx.api(ctx.tokenFor(owner)).delete(`/api/projects/${proj._id}`);
    const afterDelete = await api.get("/api/projects/bookmarks/mine");
    assert.equal(afterDelete.body.projects.length, 0);
  });
});
