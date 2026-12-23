import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  PHASE3_WEIGHTS,
  WEIGHTS,
  calculateCompatibility,
  calculateDeveloperMatch,
  calculateProjectMatch,
} from "../services/matchingService.js";
import { computeTrendingScore, getUtcDayKey } from "../utils/trendingScore.js";
import { isProjectPubliclyVisible } from "../utils/matchingHelpers.js";

describe("Phase 3 weights & backward compatibility", () => {
  it("keeps legacy 50/20/15/15 weights unchanged", () => {
    assert.deepEqual(WEIGHTS, {
      skills: 50,
      interests: 20,
      experience: 15,
      availability: 15,
    });
    assert.equal(
      calculateCompatibility(
        {
          skills: ["react", "node", "mongodb"],
          interests: ["web", "ai-ml"],
          experienceLevel: "intermediate",
          availability: "available",
        },
        {
          requiredSkills: ["react", "node", "docker", "tailwind"],
          category: "web",
          technologies: ["react", "node", "mongodb"],
          difficulty: "intermediate",
        }
      ).score,
      65
    );
  });

  it("defines Phase 3 weights summing to 100 (40/25/15/10/10)", () => {
    assert.deepEqual(PHASE3_WEIGHTS, {
      skills: 40,
      technologies: 25,
      interests: 15,
      experience: 10,
      collaboration: 10,
    });
    const sum = Object.values(PHASE3_WEIGHTS).reduce((a, b) => a + b, 0);
    assert.equal(sum, 100);
  });
});

describe("calculateProjectMatch", () => {
  const project = {
    requiredSkills: ["react", "node"],
    technologies: ["react", "mongodb"],
    category: "web",
    difficulty: "intermediate",
    openPositions: [{ role: "frontend", count: 1 }],
    visibility: "public",
  };

  it("scores a fully aligned opted-in developer at 100 with reasons", () => {
    const user = {
      skills: ["react", "node", "mongodb"],
      interests: ["web", "react"],
      preferredCategories: ["web"],
      experienceLevel: "intermediate",
      availability: "available",
      preferredRoles: ["frontend"],
      collabPreferences: { openToCollab: true, lookingForTeammates: true },
    };

    const res = calculateProjectMatch(user, project);
    assert.equal(res.score, 100);
    assert.deepEqual(res.matchedSkills, ["react", "node"]);
    assert.deepEqual(res.missingSkills, []);
    assert.ok(Array.isArray(res.reasons) && res.reasons.length >= 3);
  });

  it("never assumes collaboration opt-in just because availability is available", () => {
    const notOptedIn = {
      skills: ["react", "node"],
      interests: ["web"],
      experienceLevel: "intermediate",
      availability: "available",
      collabPreferences: { openToCollab: false, lookingForTeammates: false },
    };
    const optedIn = {
      ...notOptedIn,
      collabPreferences: { openToCollab: true, lookingForTeammates: false },
    };

    const rNo = calculateProjectMatch(notOptedIn, project);
    const rYes = calculateProjectMatch(optedIn, project);
    assert.equal(rNo.breakdown.collaboration.points, 0);
    assert.ok(rYes.breakdown.collaboration.points > rNo.breakdown.collaboration.points);
  });

  it("handles empty/missing profile info gracefully without NaN", () => {
    const res = calculateProjectMatch({}, project);
    assert.equal(Number.isFinite(res.score), true);
    assert.deepEqual(res.missingSkills, ["react", "node"]);
    assert.ok(res.reasons.length >= 1);
  });

  it("supports configurable custom weights normalized to 100", () => {
    const user = { skills: ["react"], experienceLevel: "beginner" };
    const skillsOnly = calculateProjectMatch(user, project, {
      skills: 1,
      technologies: 0,
      interests: 0,
      experience: 0,
      collaboration: 0,
    });
    assert.equal(skillsOnly.score, 50);
  });
});

describe("calculateDeveloperMatch", () => {
  it("highlights team skill gaps filled by a candidate", () => {
    const project = {
      requiredSkills: ["react", "docker"],
      technologies: ["react", "docker"],
      category: "devtools",
      difficulty: "intermediate",
      openPositions: [{ role: "devops", count: 1 }],
    };
    const candidate = {
      skills: ["docker", "react"],
      interests: ["devtools"],
      experienceLevel: "intermediate",
      availability: "available",
      preferredRoles: ["devops"],
      collabPreferences: { openToCollab: true },
    };

    const res = calculateDeveloperMatch(candidate, project, ["react"]);
    assert.deepEqual(res.fillsTeamGaps, ["docker"]);
    assert.ok(res.reasons.some((r) => r.includes("docker")));
  });
});

describe("trendingScore & visibility helpers", () => {
  it("formats UTC day key consistently", () => {
    assert.equal(getUtcDayKey(new Date("2026-12-23T23:59:59Z")), "2026-12-23");
  });

  it("ranks active recent projects above older idle projects", () => {
    const now = Date.now();
    const hot = computeTrendingScore(
      { recentViews: 10, bookmarkCount: 5, recentRequests: 3, memberCount: 3, lastActivityAt: now },
      now
    );
    const cold = computeTrendingScore(
      {
        recentViews: 10,
        bookmarkCount: 5,
        recentRequests: 3,
        memberCount: 3,
        lastActivityAt: now - 14 * 24 * 60 * 60 * 1000,
      },
      now
    );
    assert.ok(hot > cold);
  });

  it("treats legacy projects lacking flags as visible while hiding drafts and private projects", () => {
    assert.equal(isProjectPubliclyVisible({ name: "Legacy" }), true);
    assert.equal(isProjectPubliclyVisible({ isPublished: true, visibility: "public" }), true);
    assert.equal(isProjectPubliclyVisible({ isPublished: false, visibility: "public" }), false);
    assert.equal(isProjectPubliclyVisible({ isPublished: true, visibility: "private" }), false);
    assert.equal(isProjectPubliclyVisible(null), false);
  });
});
