import { useEffect, useState } from "react";
import { Clock, RotateCcw } from "lucide-react";
import { formatRelativeTime } from "../../utils/githubUtils";

function GithubStatusNote({ meta, error, onRetry }) {
  const isRateLimited = error?.code === "RATE_LIMITED";
  const initialSec = isRateLimited ? Math.max(0, error.retryAfterSec ?? 60) : 0;
  const [remainingSec, setRemainingSec] = useState(initialSec);
  const [prevError, setPrevError] = useState(error);

  if (error !== prevError) {
    setPrevError(error);
    setRemainingSec(initialSec);
  }

  useEffect(() => {
    if (!isRateLimited || remainingSec <= 0) return undefined;
    const timer = setInterval(() => {
      setRemainingSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [isRateLimited, remainingSec]);

  if (isRateLimited) {
    const minutes = Math.max(1, Math.ceil(remainingSec / 60));
    const canRetry = remainingSec <= 0;

    return (
      <div
        role="alert"
        aria-live="polite"
        className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-velvet-rose"
      >
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {canRetry
              ? "GitHub cooldown finished. You can try again now."
              : `GitHub is busy right now. Try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`}
          </span>
        </div>
        {onRetry && (
          <button
            type="button"
            disabled={!canRetry}
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover disabled:opacity-45 disabled:cursor-not-allowed px-3.5 py-1.5 text-xs font-semibold text-velvet-lavender-ink transition-colors"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Retry</span>
          </button>
        )}
      </div>
    );
  }

  if (meta?.stale) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-velvet-line/18 bg-velvet-elevated/70 px-4 py-2.5 flex items-center gap-2 text-xs text-velvet-muted"
      >
        <Clock className="w-3.5 h-3.5 text-velvet-lavender shrink-0" aria-hidden="true" />
        <span>
          GitHub is busy. Showing saved data from {formatRelativeTime(meta.fetchedAt)}.
        </span>
      </div>
    );
  }

  return null;
}

export default GithubStatusNote;
