import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { verifyEmail } from "../services/authService";
import { useAuth } from "../context/AuthContext";

function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const { updateUser } = useAuth();
  const token = searchParams.get("token") || "";

  const [status, setStatus] = useState(token ? "verifying" : "error");
  const [message, setMessage] = useState(
    token ? "" : "Verification token is missing from this link."
  );

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    verifyEmail(token)
      .then((res) => {
        if (!active) return;
        setStatus("success");
        setMessage(res.message || "Email verified successfully.");
        updateUser({ emailVerified: true });
      })
      .catch((err) => {
        if (!active) return;
        setStatus("error");
        setMessage(err.normalized?.message || "Verification link is invalid or expired.");
      });
    return () => { active = false; };
  }, [token, updateUser]);

  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-velvet-line/16 bg-velvet-card/75 backdrop-blur-xl p-8 text-center space-y-5 shadow-2xl shadow-black/40">
        <h1 className="text-3xl font-medium text-velvet-ink">
          Email{" "}
          <span className="font-serif italic font-normal text-velvet-lavender">
            verification
          </span>
        </h1>

        {status === "verifying" && (
          <div className="flex items-center justify-center gap-2 text-sm text-velvet-muted">
            <Loader2 className="w-4 h-4 animate-spin text-velvet-lavender" aria-hidden="true" />
            <span>Verifying your email...</span>
          </div>
        )}

        {status === "success" && (
          <div role="status" className="rounded-2xl border border-velvet-lavender/35 bg-velvet-lavender/12 p-4 flex items-center justify-center gap-2 text-sm text-velvet-ink">
            <CheckCircle2 className="w-4 h-4 text-velvet-lavender shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        )}

        {status === "error" && (
          <div role="alert" className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 p-4 flex items-center justify-center gap-2 text-sm text-velvet-rose">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        )}

        <Link
          to="/dashboard"
          className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
        >
          Go to Dashboard
        </Link>
      </div>
    </main>
  );
}

export default VerifyEmail;
