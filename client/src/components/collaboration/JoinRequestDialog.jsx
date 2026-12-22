import { useEffect, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { createRequest } from "../../services/requestService";
import { TEAM_ROLES } from "../../utils/teamUtils";

function JoinRequestDialog({ open, project, onClose, onSubmitted }) {
  const [message, setMessage] = useState("");
  const [preferredRole, setPreferredRole] = useState("fullstack");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event) {
      if (event.key === "Escape" && !submitting) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const created = await createRequest(project._id, {
        message: message.trim(),
        preferredRole,
      });
      toast.success("Join request sent");
      setMessage("");
      onSubmitted(created);
    } catch (err) {
      // Show server 409/400 messages directly in plain words.
      const msg =
        err.response?.data?.message || "Could not send your join request.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-velvet-bg/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-dialog-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-velvet-line/20 bg-velvet-card p-6 sm:p-7 shadow-2xl shadow-black/60 space-y-5"
      >
        <div className="space-y-1">
          <h2 id="join-dialog-title" className="text-xl font-medium text-velvet-ink">
            Request to join{" "}
            <span className="font-serif italic font-normal text-velvet-lavender">
              {project.name}
            </span>
          </h2>
          <p className="text-xs text-velvet-muted">
            Introduce yourself and pick the role you'd like to contribute in.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            aria-live="polite"
            className="flex items-start gap-2 rounded-xl border border-velvet-rose/35 bg-velvet-rose/10 px-3.5 py-2.5 text-xs text-velvet-rose"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="join-role"
            className="block text-sm font-medium text-velvet-body"
          >
            Preferred role
          </label>
          <select
            id="join-role"
            value={preferredRole}
            onChange={(e) => setPreferredRole(e.target.value)}
            className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm text-velvet-ink focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60"
          >
            {TEAM_ROLES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="join-message"
              className="block text-sm font-medium text-velvet-body"
            >
              Message (optional)
            </label>
            <span className="font-mono text-xs text-velvet-subtle">
              {message.length} / 500
            </span>
          </div>
          <textarea
            id="join-message"
            rows={4}
            maxLength={500}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share what excites you about this project or how you can help."
            className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60 resize-y"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-bg px-5 py-2 text-xs font-medium text-velvet-body disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-6 py-2 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-60 transition-colors"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{submitting ? "Sending..." : "Send request"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default JoinRequestDialog;
