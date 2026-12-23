import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { resetPassword } from "../services/authService";

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!token) {
      setError("Reset token is missing from this link.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err.normalized?.message || "Could not reset password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div aria-hidden="true" className="velvet-mesh pointer-events-none absolute inset-0 opacity-70" />
      <div className="relative w-full max-w-md bg-velvet-card/75 backdrop-blur-xl border border-velvet-line/16 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/40 space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-medium tracking-tight text-velvet-ink">
            Choose a new{" "}
            <span className="font-serif italic font-normal text-velvet-lavender">
              password
            </span>
          </h1>
          <p className="text-sm text-velvet-muted">
            Resetting your password signs out all existing sessions.
          </p>
        </div>

        {done ? (
          <div className="space-y-4">
            <div role="status" className="rounded-2xl border border-velvet-lavender/35 bg-velvet-lavender/12 p-4 flex items-start gap-2.5 text-sm text-velvet-ink">
              <CheckCircle2 className="w-4 h-4 text-velvet-lavender mt-0.5 shrink-0" aria-hidden="true" />
              <span>Password updated. You can now log in with your new password.</span>
            </div>
            <Link
              to="/login"
              className="block w-full text-center rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-2.5 text-sm font-semibold text-velvet-lavender-ink"
            >
              Go to Login
            </Link>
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
              <label htmlFor="reset-password" className="block text-sm font-medium text-velvet-body mb-1.5">
                New password
              </label>
              <div className="relative">
                <input
                  id="reset-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 pr-10 text-sm text-velvet-ink focus:outline-none focus:border-velvet-lavender"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 px-3 text-velvet-subtle hover:text-velvet-ink"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reset-confirm" className="block text-sm font-medium text-velvet-body mb-1.5">
                Confirm new password
              </label>
              <input
                id="reset-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm text-velvet-ink focus:outline-none focus:border-velvet-lavender"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-velvet-lavender-ink"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? "Updating..." : "Reset password"}</span>
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default ResetPassword;
