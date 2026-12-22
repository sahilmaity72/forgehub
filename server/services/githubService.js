import GithubCache from "../models/GithubCache.js";
import { createGithubClient } from "./githubClient.js";
import {
  STALE_RETENTION_MS,
  buildCacheKey,
  isFresh,
  isUsableStale,
  ttlFor,
} from "../utils/githubCachePolicy.js";
import { createGithubError } from "../utils/githubErrors.js";
import {
  mapRepo,
  mapUser,
  summarizeLanguages,
} from "../utils/githubParsers.js";

const mongoStore = {
  get: (key) => GithubCache.findOne({ key }).lean(),
  set: (key, doc) =>
    GithubCache.findOneAndUpdate(
      { key },
      { $set: { key, ...doc } },
      { upsert: true, returnDocument: "after" }
    ),
};

export function createGithubService({
  client,
  store = mongoStore,
  now = Date.now,
  logger = console,
}) {
  // In-flight request deduplication (prevents a "cache stampede"):
  // If 10 users open the same profile simultaneously while the cache is cold,
  // all 10 share ONE outgoing GitHub request instead of firing 10 duplicates.
  const inFlight = new Map();

  async function getCached(kind, parts, path, mapFn = (x) => x) {
    const key = buildCacheKey(kind, ...parts);
    const entry = await store.get(key);
    const currentMs = now();

    if (entry && isFresh(entry, currentMs)) {
      if (entry.status === 404) {
        throw createGithubError({
          status: 404,
          code: "NOT_FOUND",
          message: "GitHub resource not found.",
        });
      }
      return {
        data: entry.data,
        meta: { cache: "hit", fetchedAt: entry.fetchedAt, stale: false },
      };
    }

    if (inFlight.has(key)) {
      return inFlight.get(key);
    }

    const work = (async () => {
      try {
        const res = await client.getJson(path, {
          etag: entry?.status === 200 ? entry.etag : undefined,
        });
        const ts = now();
        const freshUntil = new Date(ts + ttlFor(kind));
        const expiresAt = new Date(ts + STALE_RETENTION_MS);

        if (res.status === 304 && entry?.status === 200) {
          await store.set(key, {
            kind,
            data: entry.data,
            etag: res.etag || entry.etag,
            status: 200,
            fetchedAt: entry.fetchedAt,
            freshUntil,
            expiresAt,
          });
          return {
            data: entry.data,
            meta: { cache: "revalidated", fetchedAt: entry.fetchedAt, stale: false },
          };
        }

        const mapped = mapFn(res.data);
        const fetchedAt = new Date(ts);
        await store.set(key, {
          kind,
          data: mapped,
          etag: res.etag || null,
          status: 200,
          fetchedAt,
          freshUntil,
          expiresAt,
        });
        return {
          data: mapped,
          meta: { cache: "miss", fetchedAt, stale: false },
        };
      } catch (err) {
        if (err?.code === "NOT_FOUND") {
          const ts = now();
          await store.set(key, {
            kind,
            data: null,
            etag: null,
            status: 404,
            fetchedAt: new Date(ts),
            freshUntil: new Date(ts + ttlFor("notFound")),
            expiresAt: new Date(ts + ttlFor("notFound")),
          });
          throw err;
        }

        // Stale-while-error: serve slightly old cached data if GitHub is busy/down.
        if (isUsableStale(entry, now())) {
          logger.warn?.(`GitHub fallback to stale cache (${err?.code || "ERROR"})`);
          return {
            data: entry.data,
            meta: { cache: "stale", fetchedAt: entry.fetchedAt, stale: true },
          };
        }
        throw err;
      } finally {
        inFlight.delete(key);
      }
    })();

    inFlight.set(key, work);
    return work;
  }

  async function fetchUser(username) {
    const safe = encodeURIComponent(username);
    return getCached("user", [username], `/users/${safe}`, mapUser);
  }

  async function fetchUserRepos(
    username,
    { sort = "updated", page = 1, perPage = 12, includeForks = false } = {}
  ) {
    const safe = encodeURIComponent(username);
    const clampedPage = Math.min(5, Math.max(1, page));
    const clampedPerPage = Math.min(30, Math.max(1, perPage));

    // GitHub's /users/{u}/repos only supports sorting by updated/pushed/created/full_name,
    // NOT by stars. For sort="stars", cache the first page of up to 100 repos and sort in memory.
    if (sort === "stars") {
      const result = await getCached(
        "repos",
        [username, "stars", "100"],
        `/users/${safe}/repos?type=owner&sort=updated&per_page=100&page=1`,
        (list) => (Array.isArray(list) ? list.map(mapRepo) : [])
      );
      const filtered = includeForks
        ? result.data
        : result.data.filter((r) => !r.fork);
      const sorted = [...filtered].sort((a, b) => b.stars - a.stars);
      const start = (clampedPage - 1) * clampedPerPage;
      const slice = sorted.slice(start, start + clampedPerPage);
      return {
        repos: slice,
        page: clampedPage,
        perPage: clampedPerPage,
        hasMore: start + clampedPerPage < sorted.length,
        meta: result.meta,
      };
    }

    const ghSort = sort === "pushed" ? "pushed" : "updated";
    const result = await getCached(
      "repos",
      [username, ghSort, `p${clampedPage}`, `n${clampedPerPage}`],
      `/users/${safe}/repos?type=owner&sort=${ghSort}&per_page=${clampedPerPage}&page=${clampedPage}`,
      (list) => (Array.isArray(list) ? list.map(mapRepo) : [])
    );
    const repos = includeForks
      ? result.data
      : result.data.filter((r) => !r.fork);

    return {
      repos,
      page: clampedPage,
      perPage: clampedPerPage,
      hasMore: result.data.length === clampedPerPage && clampedPage < 5,
      meta: result.meta,
    };
  }

  async function fetchRepo(owner, repo) {
    const path = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
    return getCached("repo", [owner, repo], path, mapRepo);
  }

  async function fetchRepoLanguages(owner, repo) {
    const path = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/languages`;
    return getCached("languages", [owner, repo], path, summarizeLanguages);
  }

  return {
    getCached,
    fetchUser,
    fetchUserRepos,
    fetchRepo,
    fetchRepoLanguages,
  };
}

const defaultClient = createGithubClient({
  token: process.env.GITHUB_TOKEN,
});
const defaultService = createGithubService({ client: defaultClient });

export function logGithubTokenStatus() {
  const configured = Boolean(process.env.GITHUB_TOKEN?.trim());
  console.log(`GitHub token configured: ${configured ? "yes" : "no"}`);
}

export const { fetchUser, fetchUserRepos, fetchRepo, fetchRepoLanguages } =
  defaultService;
