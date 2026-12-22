// Pure error mapper converting GitHub HTTP/network failures into safe client errors.
// Never includes tokens, raw headers, or GitHub's response body.

const MAX_RETRY_AFTER_SEC = 3600;

function readHeader(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === "function") return headers.get(name);
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target) return value;
  }
  return null;
}

function clampRetrySeconds(raw) {
  const num = Number.parseInt(String(raw ?? ""), 10);
  if (!Number.isFinite(num)) return undefined;
  return Math.min(MAX_RETRY_AFTER_SEC, Math.max(0, num));
}

export function mapGithubFailure({
  status,
  headers,
  timedOut = false,
  networkError = false,
  now = Date.now(),
} = {}) {
  if (timedOut) {
    return {
      status: 504,
      code: "UNAVAILABLE",
      message: "GitHub took too long to respond. Please try again later.",
    };
  }

  if (networkError) {
    return {
      status: 502,
      code: "UNAVAILABLE",
      message: "Could not reach GitHub right now. Please try again later.",
    };
  }

  if (status === 404) {
    return {
      status: 404,
      code: "NOT_FOUND",
      message: "GitHub resource not found.",
    };
  }

  if (status === 401) {
    // Generic message: never tell clients about server token configuration details.
    return {
      status: 502,
      code: "GITHUB_AUTH",
      message: "GitHub integration is temporarily unavailable.",
    };
  }

  if (status === 403 || status === 429) {
    const remaining = readHeader(headers, "x-ratelimit-remaining");
    const reset = readHeader(headers, "x-ratelimit-reset");
    const retryAfter = readHeader(headers, "retry-after");

    if (String(remaining) === "0") {
      const resetEpoch = Number.parseInt(String(reset ?? ""), 10);
      const retryAfterSec = Number.isFinite(resetEpoch)
        ? Math.min(MAX_RETRY_AFTER_SEC, Math.max(0, resetEpoch - Math.floor(now / 1000)))
        : 60;
      return {
        status: 503,
        code: "RATE_LIMITED",
        message: "GitHub is busy right now. Please try again shortly.",
        retryAfterSec,
      };
    }

    if (retryAfter !== null && retryAfter !== "") {
      return {
        status: 503,
        code: "RATE_LIMITED",
        message: "GitHub is busy right now. Please try again shortly.",
        retryAfterSec: clampRetrySeconds(retryAfter) ?? 60,
      };
    }

    return {
      status: 502,
      code: "UNAVAILABLE",
      message: "GitHub refused this request right now. Please try again later.",
    };
  }

  return {
    status: 502,
    code: "UNAVAILABLE",
    message: "GitHub is temporarily unavailable. Please try again later.",
  };
}

export function createGithubError(mapped) {
  const err = new Error(mapped.message);
  err.status = mapped.status;
  err.code = mapped.code;
  if (mapped.retryAfterSec !== undefined) {
    err.retryAfterSec = mapped.retryAfterSec;
  }
  return err;
}
