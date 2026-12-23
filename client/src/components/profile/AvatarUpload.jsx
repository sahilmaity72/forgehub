import { useEffect, useRef, useState } from "react";
import { Loader2, Trash2, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { removeAvatar, uploadAvatar } from "../../services/userService";
import { getInitials } from "../../utils/profileUtils";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

function AvatarUpload({ user, onUpdated }) {
  const inputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Only JPG, PNG or WebP images are allowed");
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError("File too large (max 2 MB)");
      return;
    }
    setSelectedFile(file);
  }

  async function handleSave() {
    if (!selectedFile) return;
    setError("");
    setBusy(true);
    try {
      const updated = await uploadAvatar(selectedFile);
      onUpdated(updated);
      setSelectedFile(null);
      toast.success("Avatar updated");
    } catch (err) {
      const message =
        err.response?.data?.message || "Image upload failed. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    setError("");
    setBusy(true);
    try {
      const updated = await removeAvatar();
      onUpdated(updated);
      setSelectedFile(null);
      toast.success("Avatar removed");
    } catch (err) {
      const message = err.response?.data?.message || "Could not remove avatar.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  const displaySrc = previewUrl || user?.avatar || "";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-5">
        <div className="relative w-20 h-20 rounded-full overflow-hidden border border-velvet-line/35 bg-velvet-lavender/15 flex items-center justify-center shrink-0 shadow-lg shadow-velvet-glow/20">
          {displaySrc ? (
            <img
              src={displaySrc}
              alt={`${user?.name || "Developer"}'s avatar`}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="font-mono text-xl font-semibold text-velvet-lavender">
              {getInitials(user?.name)}
            </span>
          )}
          {busy && (
            <div className="absolute inset-0 bg-velvet-bg/70 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-velvet-lavender" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={inputRef}
              id="avatar-file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={busy}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full bg-velvet-elevated hover:bg-velvet-card border border-velvet-line/25 px-4 py-2 text-xs font-medium text-velvet-ink disabled:opacity-50 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{user?.avatar ? "Change photo" : "Upload photo"}</span>
            </button>

            {selectedFile && (
              <>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-2 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-50"
                >
                  <span>Save photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  disabled={busy}
                  className="text-xs text-velvet-muted hover:text-velvet-ink"
                >
                  Cancel
                </button>
              </>
            )}

            {user?.avatar && !selectedFile && (
              <button
                type="button"
                onClick={handleRemove}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-full border border-velvet-rose/35 bg-velvet-rose/10 hover:bg-velvet-rose/20 px-3.5 py-2 text-xs font-medium text-velvet-rose disabled:opacity-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            )}
          </div>
          <p className="font-mono text-xs text-velvet-subtle">
            JPG, PNG or WebP · Max 2 MB · Preview shown before saving
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" aria-live="polite" className="text-xs text-velvet-rose">
          {error}
        </p>
      )}
    </div>
  );
}

export default AvatarUpload;
