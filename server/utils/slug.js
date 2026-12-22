import crypto from "node:crypto";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_BASE_LENGTH = 40;

/**
 * Convert arbitrary text into a clean ASCII URL slug (max 40 chars).
 * Strips accents and emoji, falls back to "project" if nothing remains.
 */
export function slugify(text) {
  if (typeof text !== "string") return "project";

  const normalized = text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // strip combining accent marks
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_BASE_LENGTH)
    .replace(/-+$/g, "");

  return normalized || "project";
}

/**
 * Append a 6-character hex suffix for uniqueness. `randomHex` is injectable
 * so unit tests are deterministic.
 */
export function makeSlug(
  title,
  randomHex = () => crypto.randomBytes(3).toString("hex")
) {
  const base = slugify(title);
  const rawSuffix = typeof randomHex === "function" ? randomHex() : randomHex;
  const suffix = String(rawSuffix || "")
    .toLowerCase()
    .replace(/[^a-f0-9]/g, "")
    .slice(0, 6)
    .padEnd(6, "0");

  return `${base}-${suffix}`;
}

export function isValidSlug(slug) {
  if (typeof slug !== "string") return false;
  if (slug.length < 3 || slug.length > 60) return false;
  return SLUG_REGEX.test(slug);
}
