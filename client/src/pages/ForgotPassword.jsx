import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { forgotPassword } from "../services/authService";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sentMessage, setSentMessage] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setError("Enter a valid email address");
      return;
    }

    setSubmitting(true);
    try {
      const res = await forgotPassword(trimmed);
      setSentMessage(
        res.message || "If an account exists with that email, a reset link has been sent."
      );
    } catch (err) {
      setError(err.normalized?.message || "Could not send reset email.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div aria-hidden="true" className="velvet-mesh pointer-events-none absolute inset-0 opacity-70" />
      <div className="relative w-full max-w-md bg-velvet-card/75 backdrop-blur-xl border border-velvet-line/16 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/40 space-y-6">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs text-velvet-muted hover:text-velvet-ink"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to login</span>
        </Link>

        <div className="space-y-1.5">
          <h1 className="text-3xl font-medium tracking-tight text-velvet-ink">
            Reset{" "}
            <span className="font-serif italic font-normal text-velvet-lavender">
              password
            </span>
          </h1>
          <p className="text-sm text-velvet-muted">
            Enter your registered email and we&apos;ll send a single-use reset link.
          </p>
        </div>

        {sentMessage ? (
          <div role="status" className="rounded-2xl border border-velvet-lavender/35 bg-velvet-lavender/12 p-4 flex items-start gap-2.5 text-sm text-velvet-ink">
            <CheckCircle2 className="w-4 h-4 text-velvet-lavender mt-0.5 shrink-0" aria-hidden="true" />
            <span>{sentMessage}</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-velvet-rose/35 bg-velvet-rose/10 px-3.5 py-2.5 text-sm text-velvet-rose">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="forgot-email" className="block text-sm font-medium text-velvet-body mb-1.5">
                Email address
              </label>
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
                className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-velvet-lavender-ink"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? "Sending..." : "Send reset link"}</span>
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default ForgotPassword;
