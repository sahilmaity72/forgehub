// Shared client helpers mirroring server/utils/githubParsers.js rules.
// Language bar styles use existing Midnight Velvet theme tokens (no hardcoded hex).

export const GITHUB_USERNAME_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

const REPO_NAME_REGEX = /^[A-Za-z0-9._-]{1,100}$/;

const LANGUAGE_SWATCH_CLASSES = {
  JavaScript: "bg-velvet-lavender",
  TypeScript: "bg-velvet-glow",
  Python: "bg-velvet-rose",
  HTML: "bg-velvet-body",
  CSS: "bg-velvet-muted",
  Java: "bg-velvet-subtle",
  Go: "bg-velvet-lavender/70",
  Rust: "bg-velvet-rose/70",
  C: "bg-velvet-line/50",
  "C++": "bg-velvet-glow/70",
  Other: "bg-velvet-faint/60",
};

export function getLanguageBarClass(languageName) {
  return LANGUAGE_SWATCH_CLASSES[languageName] || LANGUAGE_SWATCH_CLASSES.Other;
}

export function safeGithubUrl(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  return trimmed.startsWith("https://github.com/") ? trimmed : null;
}

export function safeAvatarUrl(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  return trimmed.startsWith("https://avatars.githubusercontent.com/") ? trimmed : null;
}

export function parseGithubRepoClient(input) {
  if (typeof input !== "string") {
    return { error: "Enter owner/repo or a GitHub URL" };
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
      return { error: "URL must use https://" };
    }
    if (parsed.hostname !== "github.com" && parsed.hostname !== "www.github.com") {
      return { error: "URL must point to github.com" };
    }
    if (parsed.search || parsed.hash) {
      return { error: "URL must not include query strings or fragments" };
    }
    pathname = parsed.pathname;
  } else {
    if (raw.includes("?") || raw.includes("#")) {
      return { error: "Remove query strings or fragments" };
    }
    const shorthand = raw.replace(/\/+$/, "").split("/");
    if (shorthand.length !== 2) {
      return { error: "Use owner/repo or https://github.com/owner/repo" };
    }
  }

  const parts = pathname.split("/").filter(Boolean);
  if (parts.length < 2) {
    return { error: "Include both owner and repository name" };
  }

  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, "");
  if (!GITHUB_USERNAME_REGEX.test(owner)) {
    return { error: "Invalid GitHub owner name" };
  }
  if (!repo || repo === "." || repo === ".." || !REPO_NAME_REGEX.test(repo)) {
    return { error: "Invalid GitHub repository name" };
  }

  return { owner, repo, fullName: `${owner}/${repo}`, url: `https://github.com/${owner}/${repo}` };
}

export function formatRelativeTime(iso) {
  if (!iso) return "unknown";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "unknown";
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function extractGithubError(err, fallback = "Could not load GitHub data.") {
  const data = err?.response?.data;
  return {
    status: err?.response?.status || 0,
    code: data?.code || null,
    message:
      data?.message ||
      err?.normalized?.message ||
      fallback,
    retryAfterSec:
      typeof data?.retryAfterSec === "number" ? data.retryAfterSec : null,
  };
}
