// Modular, zero-dependency email adapter.
// In development (or when no SMTP transport is injected), emails are logged
// cleanly to the server console. Swap `transport` later (e.g. nodemailer)
// without touching any authentication controller.

function getAppOrigin() {
  const configured = (process.env.CLIENT_URL || "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  return configured[0] || "http://localhost:5173";
}

function defaultConsoleTransport(message) {
  // Never log secrets in production.
  if (process.env.NODE_ENV === "production") {
    console.warn(`[EMAIL:UNCONFIGURED] skipped subject="${message.subject}"`);
    return { delivered: false, mode: "unconfigured" };
  }
  if (process.env.NODE_ENV === "test") {
    return { delivered: true, mode: "test-noop" };
  }
  console.log(
    `\n--- [DEV EMAIL] ---\nTo: ${message.to}\nSubject: ${message.subject}\n${message.text}\n-------------------\n`
  );
  return { delivered: true, mode: "console" };
}

export function createEmailService({
  transport = defaultConsoleTransport,
  appOrigin = getAppOrigin,
} = {}) {
  async function sendVerificationEmail({ to, name, token }) {
    const url = `${appOrigin()}/verify-email?token=${encodeURIComponent(token)}`;
    const greeting = name ? `Hi ${name},` : "Hi,";
    return transport({
      to,
      subject: "Verify your ForgeHub email",
      text: `${greeting}\n\nVerify your email by opening this link (expires in 24 hours):\n${url}\n\nIf you did not create a ForgeHub account, you can ignore this message.`,
      meta: { kind: "verify-email", url },
    });
  }

  async function sendPasswordResetEmail({ to, name, token }) {
    const url = `${appOrigin()}/reset-password?token=${encodeURIComponent(token)}`;
    const greeting = name ? `Hi ${name},` : "Hi,";
    return transport({
      to,
      subject: "Reset your ForgeHub password",
      text: `${greeting}\n\nReset your password by opening this link (expires in 1 hour):\n${url}\n\nIf you did not request this, you can safely ignore this message.`,
      meta: { kind: "reset-password", url },
    });
  }

  return { sendVerificationEmail, sendPasswordResetEmail };
}

const defaultEmailService = createEmailService();
export const { sendVerificationEmail, sendPasswordResetEmail } = defaultEmailService;
