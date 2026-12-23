import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { removeBanner, uploadBanner } from "../../services/userService";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 4 * 1024 * 1024;

function BannerUpload({ user, onUpdated }) {
  const inputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!selectedFile) {
      queueMicrotask(() => setPreviewUrl(""));
      return undefined;
    }
    const url = URL.createObjectURL(selectedFile);
    queueMicrotask(() => setPreviewUrl(url));
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [selectedFile]);

  function handlePick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED.includes(file.type)) {
      toast.error("Only JPG, PNG, or WebP images are allowed");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Banner too large (max 4 MB)");
      return;
    }
    setSelectedFile(file);
  }

  async function handleSave() {
    if (!selectedFile) return;
    setBusy(true);
    try {
      const updated = await uploadBanner(selectedFile);
      onUpdated(updated);
      setSelectedFile(null);
      toast.success("Banner updated");
    } catch (err) {
      toast.error(err.normalized?.message || "Banner upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    setBusy(true);
    try {
      const updated = await removeBanner();
      onUpdated(updated);
      setSelectedFile(null);
      toast.success("Banner removed");
    } catch (err) {
      toast.error(err.normalized?.message || "Could not remove banner.");
    } finally {
      setBusy(false);
    }
  }

  const displaySrc = previewUrl || user?.banner || "";

  return (
    <div className="space-y-3">
      <div className="relative w-full h-32 sm:h-40 rounded-2xl overflow-hidden border border-velvet-line/16 bg-velvet-surface flex items-center justify-center">
        {displaySrc ? (
          <img src={displaySrc} alt="Profile banner preview" className="w-full h-full object-cover" />
        ) : (
          <div className="flex items-center gap-2 text-xs text-velvet-faint">
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
            <span>No banner image set (recommended 1600×500)</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePick} className="sr-only" />
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/25 bg-velvet-elevated hover:bg-velvet-card px-4 py-1.5 text-xs font-medium text-velvet-ink disabled:opacity-50"
        >
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{user?.banner ? "Replace banner" : "Choose banner"}</span>
        </button>

        {selectedFile && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-1.5 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-50"
            >
              {busy && <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />}
              <span>Save banner</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setSelectedFile(null)}
              className="text-xs text-velvet-muted hover:text-velvet-ink"
            >
              Cancel
            </button>
          </>
        )}

        {user?.banner && !selectedFile && (
          <button
            type="button"
            disabled={busy}
            onClick={handleRemove}
            className="inline-flex items-center gap-1.5 rounded-full border border-velvet-rose/35 bg-velvet-rose/10 px-3.5 py-1.5 text-xs font-medium text-velvet-rose disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Remove</span>
          </button>
        )}
      </div>
      <p className="font-mono text-[11px] text-velvet-subtle">
        JPG, PNG or WebP · Max 4 MB · Preview shown before saving
      </p>
    </div>
  );
}

export default BannerUpload;
