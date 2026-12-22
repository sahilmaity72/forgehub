import {
  fetchRepo,
  fetchRepoLanguages,
  fetchUser,
  fetchUserRepos,
} from "../services/githubService.js";
import {
  countPrimaryLanguages,
  parseGithubRepo,
  parseGithubUsername,
} from "../utils/githubParsers.js";

const ALLOWED_SORTS = ["updated", "pushed", "stars"];

export function sendGithubError(res, err, next) {
  if (err?.code && err?.status) {
    if (err.code === "RATE_LIMITED" && err.retryAfterSec !== undefined) {
      res.setHeader("Retry-After", String(err.retryAfterSec));
    }
    const body = { message: err.message, code: err.code };
    if (err.retryAfterSec !== undefined) {
      body.retryAfterSec = err.retryAfterSec;
    }
    return res.status(err.status).json(body);
  }
  return next(err);
}

export const getGithubUser = async (req, res, next) => {
  try {
    const parsed = parseGithubUsername(req.params.username);
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    const { data: user, meta } = await fetchUser(parsed.value);
    return res.status(200).json({ user, meta });
  } catch (err) {
    return sendGithubError(res, err, next);
  }
};

export const getGithubUserRepos = async (req, res, next) => {
  try {
    const parsed = parseGithubUsername(req.params.username);
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    const sort =
      typeof req.query.sort === "string" && ALLOWED_SORTS.includes(req.query.sort)
        ? req.query.sort
        : "updated";
    const rawPage = Number.parseInt(String(req.query.page ?? ""), 10);
    const page = Number.isFinite(rawPage) ? Math.min(5, Math.max(1, rawPage)) : 1;
    const rawPerPage = Number.parseInt(String(req.query.perPage ?? ""), 10);
    const perPage = Number.isFinite(rawPerPage)
      ? Math.min(30, Math.max(1, rawPerPage))
      : 12;
    const includeForks = req.query.forks === "true";

    const result = await fetchUserRepos(parsed.value, {
      sort,
      page,
      perPage,
      includeForks,
    });

    return res.status(200).json({
      repos: result.repos,
      languages: countPrimaryLanguages(result.repos),
      page: result.page,
      perPage: result.perPage,
      hasMore: result.hasMore,
      meta: result.meta,
    });
  } catch (err) {
    return sendGithubError(res, err, next);
  }
};

export const getGithubRepo = async (req, res, next) => {
  try {
    const parsed = parseGithubRepo(`${req.params.owner}/${req.params.repo}`);
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    const [repoRes, langRes] = await Promise.all([
      fetchRepo(parsed.owner, parsed.repo),
      fetchRepoLanguages(parsed.owner, parsed.repo),
    ]);

    return res.status(200).json({
      repo: repoRes.data,
      languages: langRes.data,
      meta: {
        ...repoRes.meta,
        stale: Boolean(repoRes.meta?.stale || langRes.meta?.stale),
      },
    });
  } catch (err) {
    return sendGithubError(res, err, next);
  }
};
