// Pure cryptographic token helpers (Node built-in crypto — zero dependencies).
// Raw tokens are sent ONLY in the outbound email link; MongoDB stores ONLY
// the SHA-256 hash so a database leak never exposes usable reset/verify tokens.
import crypto from "node:crypto";

export function generateOpaqueToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function hashToken(rawToken) {
  if (typeof rawToken !== "string" || !rawToken) return "";
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function createExpiringToken({ ttlMs, bytes = 32, now = Date.now } = {}) {
  const token = generateOpaqueToken(bytes);
  const tokenHash = hashToken(token);
  const expiresAt = new Date(now() + ttlMs);
  return { token, tokenHash, expiresAt };
}

export function isTokenExpired(expiresAt, now = Date.now) {
  if (!expiresAt) return true;
  const expMs = expiresAt instanceof Date ? expiresAt.getTime() : new Date(expiresAt).getTime();
  if (Number.isNaN(expMs)) return true;
  return expMs <= now();
}
