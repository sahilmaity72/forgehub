// Pure log-redaction helpers so query tokens, cookies, and API keys never hit logs.

const SENSITIVE_HEADERS = new Set([
  "authorization",
  "cookie",
  "x-cron-secret",
  "x-api-key",
]);

export function redactUrl(url) {
  if (typeof url !== "string") return "";
  const qIndex = url.indexOf("?");
  const hashIndex = url.indexOf("#");
  let end = url.length;
  if (qIndex !== -1 && qIndex < end) end = qIndex;
  if (hashIndex !== -1 && hashIndex < end) end = hashIndex;
  return url.slice(0, end);
}

export function redactHeaders(headers) {
  if (!headers || typeof headers !== "object" || Array.isArray(headers)) {
    return {};
  }
  const safe = {};
  for (const [key, value] of Object.entries(headers)) {
    if (SENSITIVE_HEADERS.has(key.toLowerCase())) {
      safe[key] = "[redacted]";
    } else {
      safe[key] = value;
    }
  }
  return safe;
}
