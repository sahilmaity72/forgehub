import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  WEIGHTS,
  normalizeTags,
  scoreSkills,
  scoreInterests,
  scoreExperience,
  scoreAvailability,
  calculateCompatibility,
} from "../services/matchingService.js";

describe("normalizeTags", () => {
  it("trims, lowercases, drops empties, and removes duplicates", () => {
    const result = normalizeTags([" React ", "react", "", "   ", "Node.JS", "node.js"]);
    assert.deepEqual(result, ["react", "node.js"]);
  });

  it("returns empty array for non-array input", () => {
    assert.deepEqual(normalizeTags(null), []);
    assert.deepEqual(normalizeTags("react"), []);
  });
});

describe("scoreSkills", () => {
  it("returns full score on complete match", () => {
    const res = scoreSkills(["react", "node"], ["react", "node"]);
    assert.equal(res.ratio, 1);
    assert.equal(res.points, 50);
    assert.equal(res.max, WEIGHTS.skills);
    assert.deepEqual(res.matched, ["react", "node"]);
    assert.deepEqual(res.missing, []);
  });

  it("returns 0 when there is no overlap", () => {
    const res = scoreSkills(["python"], ["react", "node"]);
    assert.equal(res.ratio, 0);
    assert.equal(res.points, 0);
    assert.deepEqual(res.matched, []);
    assert.deepEqual(res.missing, ["react", "node"]);
  });

  it("returns partial ratio with matched and missing lists", () => {
    const res = scoreSkills(["react", "node", "mongodb"], ["react", "node", "docker", "tailwind"]);
    assert.equal(res.ratio, 0.5);
    assert.equal(res.points, 25);
    assert.deepEqual(res.matched, ["react", "node"]);
    assert.deepEqual(res.missing, ["docker", "tailwind"]);
  });

  it("returns neutral 0.5 ratio when project lists no required skills", () => {
    const res = scoreSkills(["react"], []);
    assert.equal(res.ratio, 0.5);
    assert.equal(res.points, 25);
    assert.deepEqual(res.matched, []);
    assert.deepEqual(res.missing, []);
  });

  it("returns 0 when user has no skills and project requires skills", () => {
    const res = scoreSkills([], ["react", "docker"]);
    assert.equal(res.ratio, 0);
    assert.equal(res.points, 0);
    assert.deepEqual(res.matched, []);
    assert.deepEqual(res.missing, ["react", "docker"]);
  });

  it("normalizes case, whitespace, and duplicates before comparing", () => {
    const res = scoreSkills([" React ", "react", "NODE"], ["react", " node ", "NODE"]);
    assert.equal(res.ratio, 1);
    assert.equal(res.points, 50);
    assert.deepEqual(res.matched, ["react", "node"]);
    assert.deepEqual(res.missing, []);
  });
});

describe("scoreInterests", () => {
  it("returns 0 when user has no interests", () => {
    const res = scoreInterests([], "web", ["react", "node"]);
    assert.equal(res.ratio, 0);
    assert.equal(res.points, 0);
    assert.deepEqual(res.matched, []);
  });

  it("scores 1 match as 0.5 ratio (10 points)", () => {
    const res = scoreInterests(["web", "ai-ml"], "web", ["react", "node"]);
    assert.equal(res.ratio, 0.5);
    assert.equal(res.points, 10);
    assert.equal(res.max, WEIGHTS.interests);
    assert.deepEqual(res.matched, ["web"]);
  });

  it("saturates at ratio 1.0 (20 points) for 2 or more matches", () => {
    const two = scoreInterests(["web", "react"], "web", ["react", "node"]);
    assert.equal(two.ratio, 1);
    assert.equal(two.points, 20);

    const three = scoreInterests(["web", "react", "node"], "web", ["react", "node"]);
    assert.equal(three.ratio, 1);
    assert.equal(three.points, 20);
  });

  it("normalizes and de-duplicates category + technologies", () => {
    const res = scoreInterests([" WEB ", "web", "React"], "Web", ["web", "REACT"]);
    assert.equal(res.ratio, 1);
    assert.equal(res.points, 20);
    assert.deepEqual(res.matched, ["web", "react"]);
  });
});

describe("scoreExperience", () => {
  it("covers every experience gap value", () => {
    const cases = [
      { user: "beginner", project: "beginner", ratio: 1.0, points: 15 },
      { user: "intermediate", project: "intermediate", ratio: 1.0, points: 15 },
      { user: "advanced", project: "advanced", ratio: 1.0, points: 15 },
      { user: "intermediate", project: "beginner", ratio: 0.75, points: 11.3 }, // gap +1
      { user: "advanced", project: "intermediate", ratio: 0.75, points: 11.3 }, // gap +1
      { user: "advanced", project: "beginner", ratio: 0.5, points: 7.5 }, // gap +2
      { user: "beginner", project: "intermediate", ratio: 0.5, points: 7.5 }, // gap -1
      { user: "intermediate", project: "advanced", ratio: 0.5, points: 7.5 }, // gap -1
      { user: "beginner", project: "advanced", ratio: 0, points: 0 }, // gap -2
    ];

    for (const c of cases) {
      const res = scoreExperience(c.user, c.project);
      assert.equal(res.ratio, c.ratio, `${c.user} vs ${c.project} ratio`);
      assert.equal(res.points, c.points, `${c.user} vs ${c.project} points`);
      assert.equal(res.max, WEIGHTS.experience);
    }
  });
});

describe("scoreAvailability", () => {
  it("scores available, limited, and unavailable correctly", () => {
    assert.deepEqual(scoreAvailability("available"), { ratio: 1, points: 15, max: 15 });
    assert.deepEqual(scoreAvailability("limited"), { ratio: 0.5, points: 7.5, max: 15 });
    assert.deepEqual(scoreAvailability("unavailable"), { ratio: 0, points: 0, max: 15 });
  });
});

describe("calculateCompatibility", () => {
  it("matches the worked example (score 65)", () => {
    const user = {
      skills: ["react", "node", "mongodb"],
      interests: ["web", "ai-ml"],
      experienceLevel: "intermediate",
      availability: "available",
    };
    const project = {
      requiredSkills: ["react", "node", "docker", "tailwind"],
      category: "web",
      technologies: ["react", "node", "mongodb"],
      difficulty: "intermediate",
    };

    const result = calculateCompatibility(user, project);
    assert.equal(result.score, 65);
    assert.equal(result.breakdown.skills.points, 25);
    assert.equal(result.breakdown.interests.points, 10);
    assert.equal(result.breakdown.experience.points, 15);
    assert.equal(result.breakdown.availability.points, 15);
  });

  it("computes a perfect score of 100", () => {
    const user = {
      skills: ["react", "node"],
      interests: ["web", "react"],
      experienceLevel: "intermediate",
      availability: "available",
    };
    const project = {
      requiredSkills: ["react", "node"],
      category: "web",
      technologies: ["react", "node"],
      difficulty: "intermediate",
    };

    assert.equal(calculateCompatibility(user, project).score, 100);
  });

  it("computes a worst-case score of 0", () => {
    const user = {
      skills: ["rust"],
      interests: ["iot"],
      experienceLevel: "beginner",
      availability: "unavailable",
    };
    const project = {
      requiredSkills: ["react", "node"],
      category: "web",
      technologies: ["react", "mongodb"],
      difficulty: "advanced",
    };

    assert.equal(calculateCompatibility(user, project).score, 0);
  });
});
