import { redactUrl } from "../utils/redact.js";
import { makeRequestId, sanitizeRequestId } from "../utils/requestId.js";

const SKIP_PATHS = new Set(["/api/health", "/api/health/ready"]);

export function requestLogger(req, res, next) {
  const incomingId = sanitizeRequestId(req.headers["x-request-id"]);
  const requestId = incomingId || makeRequestId();
  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);

  const path = redactUrl(req.originalUrl || req.url);
  if (process.env.NODE_ENV === "test" || SKIP_PATHS.has(path)) {
    return next();
  }

  const start = Date.now();
  res.on("finish", () => {
    const durationMs = Date.now() - start;
    const userId = req.user?._id ? String(req.user._id) : "-";
    // Never log query strings, email addresses, headers, or request/response bodies.
    console.log(
      `${requestId} ${req.method} ${path} ${res.statusCode} ${durationMs}ms user=${userId}`
    );
  });

  return next();
}
