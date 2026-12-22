// Pure GitHub parsers, language summarizers, and whitelist mappers.
// Zero Mongoose, Express, or network imports so tests stay fast and isolated.

// Single source of truth for GitHub usernames (reused by utils/validators.js).
// Rules: 1-39 chars, letters/digits/single internal hyphens, no leading/trailing hyphen.
export const GITHUB_USERNAME_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

const REPO_NAME_REGEX = /^[A-Za-z0-9._-]{1,100}$/;
const ALLOWED_HTML_PREFIX = "https://github.com/";
const ALLOWED_AVATAR_PREFIX = "https://avatars.githubusercontent.com/";

function safeUrl(value, prefix) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.startsWith(prefix) ? trimmed : null;
}

function toNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function toNullableString(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function roundOneDecimal(value) {
  return Math.round(value * 10) / 10;
}

export function parseGithubUsername(input) {
  if (typeof input !== "string") {
    return { error: "GitHub username must be a string" };
  }
  const value = input.trim();
  if (!value || !GITHUB_USERNAME_REGEX.test(value)) {
    return {
      error: "Invalid GitHub username (1-39 letters, digits, or single hyphens)",
    };
  }
  return { value };
}

export function parseGithubRepo(input) {
  if (typeof input !== "string") {
    return { error: "GitHub repository must be a string" };
  }
  const raw = input.trim();
  if (!raw || /\s/.test(raw) || raw.includes("..")) {
    return { error: "Enter owner/repo or a valid https://github.com/owner/repo URL" };
  }

  let pathname = raw;
  if (raw.includes("://") || raw.includes(":")) {
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      return { error: "Invalid GitHub repository URL" };
    }
    if (parsed.protocol !== "https:") {
      return { error: "GitHub repository URL must use https://" };
    }
    if (parsed.hostname !== "github.com" && parsed.hostname !== "www.github.com") {
      return { error: "Repository URL must point to github.com" };
    }
    if (parsed.search || parsed.hash) {
      return { error: "Repository URL must not include query strings or fragments" };
    }
    pathname = parsed.pathname;
  } else {
    if (raw.includes("?") || raw.includes("#")) {
      return { error: "Repository name must not include query strings or fragments" };
    }
    const shorthandParts = raw.replace(/\/+$/, "").split("/");
    if (shorthandParts.length !== 2) {
      return { error: "Use owner/repo or a full https://github.com/owner/repo URL" };
    }
  }

  const parts = pathname.split("/").filter(Boolean);
  if (parts.length < 2) {
    return { error: "Enter both owner and repository name" };
  }

  const owner = parts[0];
  let repo = parts[1].replace(/\.git$/i, "");

  if (!GITHUB_USERNAME_REGEX.test(owner)) {
    return { error: "Invalid GitHub owner name" };
  }
  if (!repo || repo === "." || repo === ".." || !REPO_NAME_REGEX.test(repo)) {
    return { error: "Invalid GitHub repository name" };
  }

  const fullName = `${owner}/${repo}`;
  return {
    owner,
    repo,
    fullName,
    url: `https://github.com/${fullName}`,
  };
}

export function summarizeLanguages(bytesByLanguage) {
  if (!bytesByLanguage || typeof bytesByLanguage !== "object" || Array.isArray(bytesByLanguage)) {
    return [];
  }

  const entries = Object.entries(bytesByLanguage)
    .map(([name, rawBytes]) => [String(name).trim(), Number(rawBytes)])
    .filter(([name, bytes]) => Boolean(name) && Number.isFinite(bytes) && bytes > 0);

  const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
  if (total <= 0) return [];

  return entries
    .sort((a, b) => b[1] - a[1])
    .map(([name, bytes]) => ({
      name,
      bytes,
      percent: roundOneDecimal((bytes / total) * 100),
    }));
}

export function countPrimaryLanguages(repos) {
  if (!Array.isArray(repos) || repos.length === 0) return [];

  const counts = new Map();
  let total = 0;

  for (const repo of repos) {
    const lang = typeof repo?.language === "string" ? repo.language.trim() : "";
    if (!lang) continue;
    counts.set(lang, (counts.get(lang) || 0) + 1);
    total += 1;
  }

  if (total === 0) return [];

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({
      name,
      repos: count,
      percent: roundOneDecimal((count / total) * 100),
    }));
}

export function mapUser(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  return {
    login: toNullableString(src.login),
    name: toNullableString(src.name),
    avatarUrl: safeUrl(src.avatar_url, ALLOWED_AVATAR_PREFIX),
    htmlUrl: safeUrl(src.html_url, ALLOWED_HTML_PREFIX),
    bio: toNullableString(src.bio),
    company: toNullableString(src.company),
    location: toNullableString(src.location),
    blog: toNullableString(src.blog),
    followers: toNumber(src.followers),
    following: toNumber(src.following),
    publicRepos: toNumber(src.public_repos),
    createdAt: toNullableString(src.created_at),
  };
}

export function mapRepo(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const topics = Array.isArray(src.topics)
    ? src.topics.filter((t) => typeof t === "string").map((t) => t.trim()).filter(Boolean)
    : [];
  const license =
    src.license && typeof src.license.spdx_id === "string" && src.license.spdx_id.trim()
      ? src.license.spdx_id.trim()
      : null;

  return {
    id: toNumber(src.id),
    name: toNullableString(src.name),
    fullName: toNullableString(src.full_name),
    description: toNullableString(src.description),
    htmlUrl: safeUrl(src.html_url, ALLOWED_HTML_PREFIX),
    language: toNullableString(src.language),
    stars: toNumber(src.stargazers_count),
    forks: toNumber(src.forks_count),
    openIssues: toNumber(src.open_issues_count),
    topics,
    fork: Boolean(src.fork),
    archived: Boolean(src.archived),
    defaultBranch: toNullableString(src.default_branch),
    pushedAt: toNullableString(src.pushed_at),
    updatedAt: toNullableString(src.updated_at),
    license,
  };
}
