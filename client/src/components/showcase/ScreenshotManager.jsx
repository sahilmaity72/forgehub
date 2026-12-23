import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Save,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  deleteScreenshot,
  reorderScreenshots,
  updateScreenshotMeta,
  uploadScreenshot,
} from "../../services/showcaseService";
import { thumbnailUrl } from "../../utils/imageUrl";

const MAX_SCREENSHOTS = 6;
const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function ScreenshotRow({ shot, index, total, disabled, onMove, onDelete, onSaveMeta }) {
  const [alt, setAlt] = useState(shot.alt || "");
  const [caption, setCaption] = useState(shot.caption || "");
  const [saving, setSaving] = useState(false);

  const dirty = alt !== (shot.alt || "") || caption !== (shot.caption || "");

  async function handleSave() {
    setSaving(true);
    await onSaveMeta(shot.id, { alt: alt.trim(), caption: caption.trim() });
    setSaving(false);
  }

  return (
    <article className="rounded-2xl border border-velvet-line/14 bg-velvet-surface/80 p-3.5 flex flex-col sm:flex-row gap-4">
      <div className="w-full sm:w-44 aspect-video rounded-xl overflow-hidden bg-velvet-bg border border-velvet-line/12 shrink-0">
        <img
          src={thumbnailUrl(shot.url, 480) || shot.url}
          alt={shot.alt || `Screenshot ${index + 1}`}
          className="w-full h-full object-cover"
        />
      </div>

      <div className="flex-1 min-w-0 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-velvet-subtle">
            {index === 0 ? "Cover · #1" : `Screenshot #${index + 1}`}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={disabled || index === 0}
              onClick={() => onMove(index, -1)}
              aria-label="Move screenshot earlier"
              className="rounded-full border border-velvet-line/18 p-1.5 text-velvet-muted hover:text-velvet-ink disabled:opacity-35 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={disabled || index === total - 1}
              onClick={() => onMove(index, 1)}
              aria-label="Move screenshot later"
              className="rounded-full border border-velvet-line/18 p-1.5 text-velvet-muted hover:text-velvet-ink disabled:opacity-35 transition-colors"
            >
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onDelete(shot.id)}
              aria-label="Delete screenshot"
              className="rounded-full border border-velvet-rose/30 bg-velvet-rose/10 p-1.5 text-velvet-rose hover:bg-velvet-rose/20 disabled:opacity-40 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <input
          type="text"
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
          maxLength={150}
          disabled={disabled}
          placeholder="Alt text (describes the image for accessibility)"
          aria-label="Screenshot alt text"
          className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/18 px-3 py-1.5 text-xs text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender"
        />

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={200}
            disabled={disabled}
            placeholder="Optional caption"
            aria-label="Screenshot caption"
            className="flex-1 min-w-0 rounded-xl bg-velvet-bg/80 border border-velvet-line/18 px-3 py-1.5 text-xs text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender"
          />
          {dirty && (
            <button
              type="button"
              disabled={disabled || saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-3 py-1.5 text-[11px] font-semibold text-velvet-lavender-ink shrink-0 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="w-3 h-3" aria-hidden="true" />
              )}
              <span>Save</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function ScreenshotManager({ projectId, screenshots = [], disabled = false, onUpdate }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Only JPG, PNG, or WebP images are allowed");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("File too large (max 4 MB)");
      return;
    }

    setBusy(true);
    try {
      const updated = await uploadScreenshot(projectId, file);
      onUpdate(updated);
      toast.success("Screenshot uploaded");
    } catch (err) {
      toast.error(
        err.normalized?.message ||
          err.response?.data?.message ||
          "Could not upload screenshot."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleMove(index, delta) {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= screenshots.length) return;
    const reordered = [...screenshots];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(nextIdx, 0, moved);

    setBusy(true);
    try {
      const updated = await reorderScreenshots(
        projectId,
        reordered.map((s) => s.id)
      );
      onUpdate(updated);
    } catch (err) {
      toast.error(err.normalized?.message || "Could not reorder screenshots.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(shotId) {
    setBusy(true);
    try {
      const updated = await deleteScreenshot(projectId, shotId);
      onUpdate(updated);
      toast.success("Screenshot removed");
    } catch (err) {
      toast.error(err.normalized?.message || "Could not delete screenshot.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveMeta(shotId, meta) {
    try {
      const updated = await updateScreenshotMeta(projectId, shotId, meta);
      onUpdate(updated);
      toast.success("Screenshot updated");
    } catch (err) {
      toast.error(err.normalized?.message || "Could not update screenshot.");
    }
  }

  const canUpload = !disabled && !busy && screenshots.length < MAX_SCREENSHOTS;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
            Screenshots ({screenshots.length} / {MAX_SCREENSHOTS})
          </h3>
          <p className="text-xs text-velvet-muted mt-0.5">
            The first screenshot is used as the cover image. JPG, PNG, or WebP up to 4 MB.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          disabled={!canUpload}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-full border border-velvet-lavender/35 bg-velvet-lavender/12 hover:bg-velvet-lavender/20 px-4 py-1.5 text-xs font-medium text-velvet-lavender disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
        >
          {busy ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{busy ? "Working..." : "Upload screenshot"}</span>
        </button>
      </div>

      {screenshots.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-velvet-line/20 bg-velvet-surface/50 p-6 text-center text-xs text-velvet-muted">
          No screenshots yet. Upload at least one image before publishing.
        </div>
      ) : (
        <div className="space-y-3">
          {screenshots.map((shot, index) => (
            <ScreenshotRow
              key={shot.id}
              shot={shot}
              index={index}
              total={screenshots.length}
              disabled={disabled || busy}
              onMove={handleMove}
              onDelete={handleDelete}
              onSaveMeta={handleSaveMeta}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default ScreenshotManager;
