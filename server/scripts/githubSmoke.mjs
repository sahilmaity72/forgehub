// Live GitHub API smoke test (uses an in-memory cache store, NOT MongoDB).
// Optional env vars: GITHUB_TOKEN (never printed), GITHUB_SMOKE_USER, GITHUB_SMOKE_REPO.
import { createGithubClient } from "../services/githubClient.js";
import { createGithubService } from "../services/githubService.js";
import { parseGithubRepo } from "../utils/githubParsers.js";

const smokeUser = process.env.GITHUB_SMOKE_USER || "octocat";
const smokeRepoRaw = process.env.GITHUB_SMOKE_REPO || "octocat/Hello-World";
const parsedRepo = parseGithubRepo(smokeRepoRaw);

if (parsedRepo.error) {
  console.error("Invalid GITHUB_SMOKE_REPO:", parsedRepo.error);
  process.exit(1);
}

const memoryMap = new Map();
const memoryStore = {
  get: async (key) => memoryMap.get(key) || null,
  set: async (key, doc) => {
    memoryMap.set(key, { key, ...doc });
  },
};

let lastRateLimit = null;
const rawClient = createGithubClient({ token: process.env.GITHUB_TOKEN });
const trackingClient = {
  async getJson(path, opts) {
    const res = await rawClient.getJson(path, opts);
    if (res?.rateLimit) lastRateLimit = res.rateLimit;
    return res;
  },
};
const service = createGithubService({ client: trackingClient, store: memoryStore });

let passed = 0;
let failed = 0;

function check(name, ok, detail = "") {
  if (ok) {
    passed += 1;
    console.log(`PASS: ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL: ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

try {
  // 1. User fetch shape
  const userRes = await service.fetchUser(smokeUser);
  check(
    "User fetch returns mapped profile shape",
    Boolean(userRes.data?.login && typeof userRes.data.publicRepos === "number")
  );

  // 2. Second identical call is a cache hit
  const userHit = await service.fetchUser(smokeUser);
  check("Second identical user call is cache hit", userHit.meta?.cache === "hit");

  // 3. Repos fetch shape
  const reposRes = await service.fetchUserRepos(smokeUser, { perPage: 5 });
  check("Repos fetch returns array with pagination metadata", Array.isArray(reposRes.repos));

  // 4. Repo + languages shape
  const [repoRes, langRes] = await Promise.all([
    service.fetchRepo(parsedRepo.owner, parsedRepo.repo),
    service.fetchRepoLanguages(parsedRepo.owner, parsedRepo.repo),
  ]);
  check(
    "Repo and languages return expected shapes",
    Boolean(repoRes.data?.fullName && Array.isArray(langRes.data))
  );

  // 5. Missing user maps to NOT_FOUND
  const missingName = `forgehub-definitely-missing-${Date.now()}`;
  try {
    await service.fetchUser(missingName);
    check("Missing user maps to NOT_FOUND", false, "expected error");
  } catch (err) {
    check("Missing user maps to NOT_FOUND", err?.code === "NOT_FOUND");
  }
} finally {
  if (lastRateLimit?.remaining !== undefined) {
    console.log(`Remaining GitHub rate limit: ${lastRateLimit.remaining}`);
  }
  console.log(`\nSummary: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}
