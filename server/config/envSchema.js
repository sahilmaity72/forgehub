// Pure startup environment validator (no DB, no Express, no network).
// Names failing variables clearly, but NEVER echoes any secret or env value.

const PLACEHOLDER_TERMS = ["change", "secret", "example", "your_"];

function isPlaceholderSecret(value) {
  const lower = value.toLowerCase();
  if (PLACEHOLDER_TERMS.some((term) => lower.includes(term))) return true;
  // Reject strings made of a single repeated character (e.g. "aaaa...").
  if (value.length > 0 && new Set(value).size === 1) return true;
  return false;
}

function isValidOrigin(raw) {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    // Origin only: reject any non-root path, query string, or hash.
    if (parsed.pathname !== "/" || parsed.search || parsed.hash) return false;
    if (parsed.username || parsed.password) return false;
    return true;
  } catch {
    return false;
  }
}

export function validateEnv(env = {}, { production = false } = {}) {
  const issues = [];
  const push = (msg) => issues.push(msg);

  const mongoUri = typeof env.MONGO_URI === "string" ? env.MONGO_URI.trim() : "";
  if (
    !mongoUri ||
    (!mongoUri.startsWith("mongodb://") && !mongoUri.startsWith("mongodb+srv://"))
  ) {
    push("MONGO_URI is missing or must start with mongodb:// or mongodb+srv://");
  }

  const jwtSecret = typeof env.JWT_SECRET === "string" ? env.JWT_SECRET.trim() : "";
  if (!jwtSecret || jwtSecret.length < 32) {
    push("JWT_SECRET must be at least 32 characters long");
  } else if (isPlaceholderSecret(jwtSecret)) {
    push("JWT_SECRET appears to be a placeholder value");
  }

  const clientUrl = typeof env.CLIENT_URL === "string" ? env.CLIENT_URL.trim() : "";
  if (production && !clientUrl) {
    push("CLIENT_URL is required in production");
  } else if (clientUrl) {
    const entries = clientUrl.split(",").map((s) => s.trim()).filter(Boolean);
    if (entries.length === 0 || !entries.every(isValidOrigin)) {
      push("CLIENT_URL must contain valid http(s) origins with no path");
    }
  }

  if (env.TRUST_PROXY !== undefined && String(env.TRUST_PROXY).trim() !== "") {
    const rawProxy = String(env.TRUST_PROXY).trim();
    const num = Number(rawProxy);
    if (!/^\d+$/.test(rawProxy) || !Number.isInteger(num) || num < 0 || num > 5) {
      push("TRUST_PROXY must be an integer between 0 and 5");
    }
  }

  const cloudNames = [
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ];
  const presentCount = cloudNames.filter(
    (name) => typeof env[name] === "string" && env[name].trim().length > 0
  ).length;
  if (presentCount > 0 && presentCount < cloudNames.length) {
    push(
      "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET must be all present or all absent"
    );
  }

  // GITHUB_TOKEN is optional.
  return production
    ? { errors: issues, warnings: [] }
    : { errors: [], warnings: issues };
}
