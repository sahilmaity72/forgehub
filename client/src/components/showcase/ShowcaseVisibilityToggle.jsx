import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { updateMyShowcaseVisibility } from "../../services/showcaseService";

function ShowcaseVisibilityToggle({ projectId, initialHidden = false, onChanged }) {
  const [hidden, setHidden] = useState(Boolean(initialHidden));
  const [busy, setBusy] = useState(false);

  async function handleToggle() {
    const next = !hidden;
    setBusy(true);
    try {
      const data = await updateMyShowcaseVisibility(projectId, next);
      setHidden(Boolean(data.hidden));
      onChanged?.(Boolean(data.hidden));
      toast.success(
        data.hidden
          ? "Your profile is now hidden on the public showcase"
          : "Your profile is now visible on the public showcase"
      );
    } catch (err) {
      toast.error(
        err.normalized?.message || "Could not update showcase visibility."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-velvet-line/14 bg-velvet-card/65 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
      <div className="space-y-0.5 max-w-lg">
        <p className="text-sm font-medium text-velvet-ink">
          Public showcase credit
        </p>
        <p className="text-xs text-velvet-muted">
          Choose whether your name and avatar appear in the &ldquo;Built by&rdquo; list if this project is published.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={!hidden}
        disabled={busy}
        onClick={handleToggle}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender ${
          hidden
            ? "border-velvet-line/20 bg-velvet-surface text-velvet-muted hover:text-velvet-ink"
            : "border-velvet-lavender/40 bg-velvet-lavender/15 text-velvet-lavender"
        }`}
      >
        {busy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
        ) : hidden ? (
          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        <span>{hidden ? "Hidden from showcase" : "Visible on showcase"}</span>
      </button>
    </div>
  );
}

export default ShowcaseVisibilityToggle;
