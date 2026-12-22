import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, X } from "lucide-react";
import toast from "react-hot-toast";
import { connectProjectRepo } from "../../services/githubService";
import {
  extractGithubError,
  parseGithubRepoClient,
} from "../../utils/githubUtils";

function ConnectRepoDialog({ open, projectId, onConnected, onClose }) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    function onKey(e) {
      if (e.key === "Escape" && !busy) onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (prev && typeof prev.focus === "function") prev.focus();
    };
  }, [open, busy, onClose]);

  if (!open) return null;

  const trimmed = input.trim();
  const parsed = trimmed ? parseGithubRepoClient(trimmed) : null;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!parsed || parsed.error) return;

    setBusy(true);
    setServerError("");
    try {
      const updated = await connectProjectRepo(projectId, trimmed);
      toast.success("GitHub repository connected");
      setInput("");
      onConnected?.(updated);
      onClose();
    } catch (err) {
      const mapped = extractGithubError(
        err,
        "Repository not found or not public."
      );
      setServerError(mapped.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-velvet-bg/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-repo-title"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-velvet-line/20 bg-velvet-card p-6 sm:p-7 shadow-2xl shadow-black/60 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="connect-repo-title" className="text-xl font-medium text-velvet-ink">
              Connect repository
            </h2>
            <p className="mt-1 text-xs text-velvet-muted">
              Enter <span className="font-mono text-velvet-body">owner/repo</span> or paste a public GitHub URL.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close dialog"
            className="rounded-full p-1.5 text-velvet-muted hover:text-velvet-ink hover:bg-velvet-elevated disabled:opacity-50"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="connect-repo-input" className="block text-xs font-medium text-velvet-body">
            GitHub repository
          </label>
          <input
            id="connect-repo-input"
            type="text"
            autoFocus
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (serverError) setServerError("");
            }}
            placeholder="octocat/Hello-World"
            className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm font-mono text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60"
          />
          {parsed?.error && (
            <p aria-live="polite" className="text-xs text-velvet-rose">
              {parsed.error}
            </p>
          )}
          {parsed?.url && (
            <p aria-live="polite" className="inline-flex items-center gap-1.5 text-xs font-mono text-velvet-lavender">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{parsed.fullName}</span>
            </p>
          )}
        </div>

        {serverError && (
          <div
            role="alert"
            aria-live="polite"
            className="flex items-start gap-2 rounded-xl border border-velvet-rose/35 bg-velvet-rose/10 px-3.5 py-2.5 text-xs text-velvet-rose"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-bg px-5 py-2 text-xs font-medium text-velvet-body disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || !parsed || Boolean(parsed.error)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-50"
          >
            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            <span>{busy ? "Verifying..." : "Verify and connect"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default ConnectRepoDialog;
