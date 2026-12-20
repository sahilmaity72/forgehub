import { useRef, useState } from "react";
import { Loader2, Trash2, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { removeAvatar, uploadAvatar } from "../../services/userService";
import { getInitials } from "../../utils/profileUtils";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

function AvatarUpload({ user, onUpdated }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    // Reset input so re-selecting the same file triggers onChange again.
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

    setBusy(true);
    try {
      const updated = await uploadAvatar(file);
      onUpdated(updated);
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
      toast.success("Avatar removed");
    } catch (err) {
      const message =
        err.response?.data?.message || "Could not remove avatar.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-5">
        <div className="relative w-20 h-20 rounded-full overflow-hidden border border-velvet-line/35 bg-velvet-lavender/15 flex items-center justify-center shrink-0 shadow-lg shadow-velvet-glow/20">
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={`${user.name || "Developer"}'s avatar`}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="font-mono text-xl font-semibold text-velvet-lavender">
              {getInitials(user?.name)}
            </span>
          )}
          {busy && (
            <div className="absolute inset-0 bg-velvet-bg/70 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-velvet-lavender" />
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
              className="inline-flex items-center gap-2 rounded-full bg-velvet-elevated hover:bg-velvet-card border border-velvet-line/25 px-4 py-2 text-xs font-medium text-velvet-ink disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{user?.avatar ? "Change photo" : "Upload photo"}</span>
            </button>

            {user?.avatar && (
              <button
                type="button"
                onClick={handleRemove}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-full border border-velvet-rose/35 bg-velvet-rose/10 hover:bg-velvet-rose/20 px-3.5 py-2 text-xs font-medium text-velvet-rose disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-rose"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            )}
          </div>
          <p className="font-mono text-xs text-velvet-subtle">
            JPG, PNG or WebP · Max 2 MB · Cropped to 400×400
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
