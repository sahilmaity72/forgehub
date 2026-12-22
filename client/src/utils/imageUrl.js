// Safe URL helpers for public showcase rendering.
// Only transforms URLs hosted on Cloudinary's official CDN so untrusted hosts
// can never be rewritten into broken or misleading links.

const CLOUDINARY_HOST = "res.cloudinary.com";
const UPLOAD_MARKER = "/image/upload/";

export function thumbnailUrl(url, width = 800) {
  if (typeof url !== "string" || !url.trim()) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== "https:") return null;
    if (parsed.hostname !== CLOUDINARY_HOST) return parsed.toString();

    const idx = parsed.pathname.indexOf(UPLOAD_MARKER);
    if (idx === -1) return parsed.toString();

    const safeWidth = Math.max(120, Math.min(2000, Math.round(Number(width) || 800)));
    const transform = `c_limit,w_${safeWidth},q_auto,f_auto/`;
    const before = parsed.pathname.slice(0, idx + UPLOAD_MARKER.length);
    const after = parsed.pathname.slice(idx + UPLOAD_MARKER.length);

    // Skip if a transform segment is already inserted directly after /upload/.
    if (/^(c_|w_|q_|f_)/.test(after)) return parsed.toString();
    parsed.pathname = `${before}${transform}${after}`;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function safeExternalUrl(value, { githubOnly = false } = {}) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const allowedProtocols = githubOnly ? ["https:"] : ["https:", "http:"];
    if (!allowedProtocols.includes(parsed.protocol)) return null;
    if (parsed.username || parsed.password) return null;
    if (
      githubOnly &&
      parsed.hostname !== "github.com" &&
      parsed.hostname !== "www.github.com"
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function formatShowcaseDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
