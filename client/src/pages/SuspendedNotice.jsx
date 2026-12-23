import { Link, useLocation } from "react-router-dom";
import { ShieldBan } from "lucide-react";
import { SUSPENDED_REASON_KEY } from "../services/api";

function SuspendedNotice() {
  const location = useLocation();
  const reason =
    location.state?.reason ||
    sessionStorage.getItem(SUSPENDED_REASON_KEY) ||
    "";

  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-5 py-16">
      <div className="w-full max-w-md rounded-3xl border border-velvet-rose/35 bg-velvet-card/80 backdrop-blur-xl p-8 text-center space-y-5 shadow-2xl shadow-black/50">
        <div className="w-12 h-12 rounded-2xl border border-velvet-rose/35 bg-velvet-rose/12 flex items-center justify-center mx-auto">
          <ShieldBan className="w-6 h-6 text-velvet-rose" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-medium text-velvet-ink">
            Your account has been{" "}
            <span className="font-serif italic font-normal text-velvet-rose">
              suspended
            </span>
          </h1>
          {reason && (
            <p className="rounded-xl border border-velvet-line/14 bg-velvet-surface px-4 py-2.5 text-sm text-velvet-body">
              Reason: {reason}
            </p>
          )}
          <p className="text-sm text-velvet-muted leading-relaxed">
            If you think this is a mistake, contact the site owner.
          </p>
        </div>

        <Link
          to="/showcase"
          className="inline-block rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-bg px-5 py-2 text-xs font-medium text-velvet-ink transition-colors"
        >
          Browse public showcases
        </Link>
      </div>
    </main>
  );
}

export default SuspendedNotice;
