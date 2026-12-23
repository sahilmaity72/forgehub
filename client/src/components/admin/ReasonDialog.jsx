import { useEffect, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";

function ReasonDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  confirmMatch = "",
  busy = false,
  onConfirm,
  onCancel,
}) {
  const [reason, setReason] = useState("");
  const [typed, setTyped] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus();
    function onKeyDown(e) {
      if (e.key === "Escape" && !busy) onCancel();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  const trimmed = reason.trim();
  const reasonOk = trimmed.length >= 3 && trimmed.length <= 200;
  const matchOk = !confirmMatch || typed.trim() === confirmMatch;
  const canSubmit = reasonOk && matchOk && !busy;

  function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    onConfirm(trimmed);
    setReason("");
    setTyped("");
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reason-dialog-title"
      onClick={() => !busy && onCancel()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-velvet-bg/80 backdrop-blur-sm"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-velvet-line/20 bg-velvet-card p-6 sm:p-7 shadow-2xl shadow-black/60 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <h2 id="reason-dialog-title" className="text-xl font-medium text-velvet-ink">
              {title}
            </h2>
            {description && (
              <p className="text-xs leading-relaxed text-velvet-muted">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-full p-1 text-velvet-muted hover:text-velvet-ink"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="admin-action-reason"
            className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
          >
            Reason ({trimmed.length} / 200)
          </label>
          <textarea
            ref={inputRef}
            id="admin-action-reason"
            rows={3}
            maxLength={200}
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Describe why this action is being taken (3–200 characters)"
            className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2 text-xs text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender"
          />
        </div>

        {confirmMatch && (
          <div className="space-y-1.5">
            <label
              htmlFor="admin-confirm-match"
              className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
            >
              Type &ldquo;{confirmMatch}&rdquo; to confirm
            </label>
            <input
              id="admin-confirm-match"
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-rose/35 px-3.5 py-2 text-xs text-velvet-ink focus:outline-none focus:border-velvet-rose"
            />
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-full border border-velvet-line/20 bg-velvet-elevated px-4 py-2 text-xs font-medium text-velvet-body"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-velvet-rose/40 bg-velvet-rose/18 hover:bg-velvet-rose/28 px-4 py-2 text-xs font-semibold text-velvet-rose disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default ReasonDialog;
