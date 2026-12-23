import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  EyeOff,
  Loader2,
  Rocket,
  Trash2,
} from "lucide-react";

function PublishChecklist({
  showcase,
  busyAction,
  onPublish,
  onUnpublish,
  onDelete,
}) {
  const checklist = showcase?.checklist || { ready: false, missing: [] };
  const status = showcase?.status || "draft";
  const isPublished = status === "published";
  const isHidden = status === "hidden";

  return (
    <section className="rounded-2xl border border-velvet-line/14 bg-velvet-surface/80 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Publish status
        </h3>
        <span
          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
            isPublished
              ? "border-velvet-lavender/40 bg-velvet-lavender/15 text-velvet-lavender"
              : isHidden
              ? "border-velvet-rose/40 bg-velvet-rose/15 text-velvet-rose"
              : "border-velvet-line/20 bg-velvet-card text-velvet-muted"
          }`}
        >
          {showcase?.exists ? status : "Not started"}
        </span>
      </div>

      {isHidden ? (
        <div
          role="alert"
          className="rounded-xl border border-velvet-rose/35 bg-velvet-rose/10 p-3.5 text-xs text-velvet-rose space-y-1"
        >
          <p className="font-semibold">Hidden by moderators</p>
          {showcase?.hiddenReason && (
            <p className="text-velvet-body">Reason: {showcase.hiddenReason}</p>
          )}
          <p className="text-velvet-muted">
            Publishing and unpublishing are disabled while this showcase is hidden.
          </p>
        </div>
      ) : checklist.ready ? (
        <div className="flex items-center gap-2 text-xs text-velvet-lavender">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {isPublished
              ? "Your showcase is live on the public gallery."
              : "Everything is ready. Publish to appear in the public gallery."}
          </span>
        </div>
      ) : (
        <ul className="space-y-2">
          {(checklist.missing || []).map((item) => (
            <li
              key={item}
              className="flex items-start gap-2 text-xs text-velvet-muted"
            >
              <AlertCircle
                className="w-3.5 h-3.5 text-velvet-rose shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        {!isHidden && !isPublished && (
          <button
            type="button"
            disabled={!showcase?.exists || !checklist.ready || Boolean(busyAction)}
            onClick={onPublish}
            className="inline-flex items-center gap-1.5 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-2 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            {busyAction === "publish" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Rocket className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>Publish showcase</span>
          </button>
        )}

        {isPublished && (
          <>
            <Link
              to={`/showcase/${encodeURIComponent(showcase.slug)}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-2 text-xs font-semibold text-velvet-lavender-ink transition-colors"
            >
              <span>View public page</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={onUnpublish}
              className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/25 bg-velvet-elevated hover:bg-velvet-card px-4 py-2 text-xs font-medium text-velvet-body disabled:opacity-50 transition-colors"
            >
              {busyAction === "unpublish" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Unpublish</span>
            </button>
          </>
        )}

        {showcase?.exists && (
          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={onDelete}
            className="inline-flex items-center gap-1.5 rounded-full border border-velvet-rose/35 bg-velvet-rose/10 hover:bg-velvet-rose/20 px-4 py-2 text-xs font-medium text-velvet-rose disabled:opacity-50 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Delete</span>
          </button>
        )}
      </div>
    </section>
  );
}

export default PublishChecklist;
