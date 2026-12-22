import { createGithubError, mapGithubFailure } from "../utils/githubErrors.js";

const DEFAULT_BASE_URL = "https://api.github.com";

// Safe HTTP client wrapper for GitHub's REST API using Node's built-in fetch.
export function createGithubClient({
  fetchImpl = fetch,
  token,
  baseUrl = DEFAULT_BASE_URL,
  timeoutMs = 8000,
  now = Date.now,
} = {}) {
  const parsedBase = new URL(baseUrl);
  const canSendToken =
    typeof token === "string" &&
    token.trim().length > 0 &&
    parsedBase.hostname === "api.github.com";

  async function getJson(path, { etag } = {}) {
    if (
      typeof path !== "string" ||
      !path.startsWith("/") ||
      path.includes("://") ||
      path.includes("..")
    ) {
      throw createGithubError({
        status: 400,
        code: "INVALID_PATH",
        message: "Invalid GitHub API path",
      });
    }

    const url = new URL(path, parsedBase);
    const headers = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "ForgeHub",
    };

    if (etag) headers["If-None-Match"] = etag;
    // Never send our GitHub token to any host other than api.github.com.
    if (canSendToken) headers.Authorization = `Bearer ${token.trim()}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchImpl(url.toString(), {
        method: "GET",
        headers,
        signal: controller.signal,
      });

      const nextEtag = response.headers?.get?.("etag") || null;
      const rateLimit = {
        remaining: response.headers?.get?.("x-ratelimit-remaining") ?? null,
        reset: response.headers?.get?.("x-ratelimit-reset") ?? null,
      };

      if (response.status === 304) {
        return { status: 304, etag: nextEtag || etag || null, rateLimit };
      }

      if (response.status === 200) {
        const data = await response.json();
        return { status: 200, data, etag: nextEtag, rateLimit };
      }

      throw createGithubError(
        mapGithubFailure({
          status: response.status,
          headers: response.headers,
          now: now(),
        })
      );
    } catch (err) {
      if (err?.code && err?.status) throw err;

      if (err?.name === "AbortError") {
        throw createGithubError(mapGithubFailure({ timedOut: true, now: now() }));
      }

      throw createGithubError(mapGithubFailure({ networkError: true, now: now() }));
    } finally {
      clearTimeout(timer);
    }
  }

  return { getJson };
}
