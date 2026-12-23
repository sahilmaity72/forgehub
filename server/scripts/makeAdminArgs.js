// Pure CLI argument parser for scripts/makeAdmin.js (no DB or network imports).
const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseMakeAdminArgs(argv = [], env = process.env) {
  const args = Array.isArray(argv) ? argv : [];
  let email = "";
  let revoke = false;
  let confirmed = false;

  for (const raw of args) {
    if (typeof raw !== "string") continue;
    const token = raw.trim();
    if (!token) continue;
    if (token === "--revoke") {
      revoke = true;
    } else if (token === "--yes") {
      confirmed = true;
    } else if (token.startsWith("--")) {
      return { error: `Unknown flag: ${token}` };
    } else if (!email) {
      email = token.toLowerCase();
    } else {
      return { error: "Provide exactly one email address" };
    }
  }

  if (!email || !BASIC_EMAIL_REGEX.test(email)) {
    return { error: "Please provide a valid email address" };
  }

  if (env?.NODE_ENV === "production" && !confirmed) {
    return { error: "Refusing to run in production without --yes" };
  }

  return { email, revoke, confirmed };
}
