// Pure request-ID helpers (safe correlation IDs for logs & error responses).
import crypto from "node:crypto";

const REQUEST_ID_REGEX = /^[A-Za-z0-9-]{8,64}$/;

export function makeRequestId(randomHex = () => crypto.randomBytes(8).toString("hex")) {
  return String(randomHex());
}

export function sanitizeRequestId(incoming) {
  if (typeof incoming !== "string") return null;
  const trimmed = incoming.trim();
  return REQUEST_ID_REGEX.test(trimmed) ? trimmed : null;
}
