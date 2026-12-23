import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import toast from "react-hot-toast";
import { submitReport } from "../../services/reportService";

const REASONS = [
  { value: "spam", label: "Spam or self-promotion" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "harassment", label: "Harassment or abuse" },
  { value: "copyright", label: "Copyright or stolen work" },
  { value: "misleading", label: "Misleading information" },
  { value: "other", label: "Other" },
];

function ReportDialog({ open, targetType, targetId, targetLabel, onClose }) {
  const [reason, setReason] = useState("spam");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(e) {
      if (e.key === "Escape" && !submitting) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitReport({
        targetType,
        targetId,
        reason,
        details: details.trim(),
      });
      toast.success("Thanks. We'll review it.");
      setDetails("");
      setReason("spam");
      onClose();
    } catch (err) {
      if (err.response?.status === 409) {
        toast.error(err.normalized?.message || "You've already reported this.");
      } else {
        toast.error(err.normalized?.message || "Could not submit report.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-dialog-title"
      onClick={() => !submitting && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-velvet-bg/80 backdrop-blur-sm"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-velvet-line/20 bg-velvet-card p-6 space-y-5 shadow-2xl shadow-black/60"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 id="report-dialog-title" className="text-xl font-medium text-velvet-ink">
              Report {targetType}
            </h2>
            {targetLabel && (
              <p className="text-xs text-velvet-muted truncate">{targetLabel}</p>
            )}
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close report dialog"
            className="rounded-full p-1 text-velvet-muted hover:text-velvet-ink"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="user-report-reason"
            className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
          >
            Reason
          </label>
          <select
            id="user-report-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 text-xs text-velvet-ink"
          >
            {REASONS.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="user-report-details"
            className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
          >
            Details (optional, {details.length} / 500)
          </label>
          <textarea
            id="user-report-details"
            rows={3}
            maxLength={500}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Share any context that helps moderators review this..."
            className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2 text-xs text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-full border border-velvet-line/20 bg-velvet-elevated px-4 py-2 text-xs font-medium text-velvet-body"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-velvet-rose/40 bg-velvet-rose/18 hover:bg-velvet-rose/28 px-4 py-2 text-xs font-semibold text-velvet-rose disabled:opacity-50"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            <span>Submit report</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default ReportDialog;
