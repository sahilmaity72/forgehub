import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Unlink } from "lucide-react";
import toast from "react-hot-toast";
import { linkGithub, unlinkGithub } from "../../services/githubService";
import {
  GITHUB_USERNAME_REGEX,
  extractGithubError,
} from "../../utils/githubUtils";
import ConfirmDialog from "../projects/ConfirmDialog";

function LinkGithubForm({ user, onUpdated }) {
  const [username, setUsername] = useState(user?.githubUsername || "");
  const [busy, setBusy] = useState(false);
  const [unlinking, setUnlinking] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState("");

  const isLinked = Boolean(user?.githubLinkedAt && user?.githubUsername);

  async function handleLink(event) {
    event.preventDefault();
    const cleaned = username.trim();
    if (!GITHUB_USERNAME_REGEX.test(cleaned)) {
      setError("Use 1-39 letters, digits, or single hyphens.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const updated = await linkGithub(cleaned);
      setUsername(updated.githubUsername || cleaned);
      onUpdated?.(updated);
      toast.success(`Linked @${updated.githubUsername}`);
    } catch (err) {
      const mapped = extractGithubError(err, "Could not link GitHub account.");
      setError(mapped.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmUnlink() {
    setUnlinking(true);
    try {
      const updated = await unlinkGithub();
      setUsername("");
      onUpdated?.(updated);
      toast.success("GitHub account unlinked");
    } catch (err) {
      const mapped = extractGithubError(err, "Could not unlink GitHub account.");
      toast.error(mapped.message);
    } finally {
      setUnlinking(false);
      setConfirmOpen(false);
    }
  }

  return (
    <div className="space-y-4">
      {isLinked && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-velvet-lavender/25 bg-velvet-lavender/10 px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-2 text-velvet-lavender font-mono">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Linked on ForgeHub: @{user.githubUsername}
          </span>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-1 text-velvet-rose hover:text-velvet-ink transition-colors"
          >
            <Unlink className="w-3 h-3" aria-hidden="true" />
            <span>Unlink</span>
          </button>
        </div>
      )}

      <form onSubmit={handleLink} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 min-w-0">
          <label htmlFor="link-github-username" className="sr-only">
            GitHub username
          </label>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-mono text-sm text-velvet-faint"
          >
            @
          </span>
          <input
            id="link-github-username"
            type="text"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (error) setError("");
            }}
            placeholder="octocat"
            className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 pl-8 pr-3.5 py-2.5 text-sm font-mono text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60"
          />
        </div>
        <button
          type="submit"
          disabled={busy || !username.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2.5 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-50 shrink-0 transition-colors"
        >
          {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
          <span>{busy ? "Checking..." : "Check and link"}</span>
        </button>
      </form>

      {error && (
        <p
          role="alert"
          aria-live="polite"
          className="inline-flex items-center gap-1.5 text-xs text-velvet-rose"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      <p className="text-[11px] text-velvet-faint">
        Linking confirms the username exists on GitHub. It does not prove ownership.
      </p>

      <ConfirmDialog
        open={confirmOpen}
        title="Unlink GitHub account?"
        description="Your GitHub username and Linked badge will be cleared from your ForgeHub profile."
        confirmLabel={unlinking ? "Unlinking..." : "Unlink"}
        busy={unlinking}
        onConfirm={handleConfirmUnlink}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

export default LinkGithubForm;
