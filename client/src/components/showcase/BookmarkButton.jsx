import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bookmark } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import {
  bookmarkShowcase,
  unbookmarkShowcase,
} from "../../services/showcaseService";

function BookmarkButton({ slug, bookmarked = false, onChange, showLabel = false }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);

  async function handleToggle(event) {
    event.preventDefault();
    event.stopPropagation();

    if (!user) {
      toast("Log in to bookmark projects");
      navigate("/login", { state: { from: location } });
      return;
    }
    if (busy) return;

    const prev = bookmarked;
    const next = !prev;
    setBusy(true);
    onChange?.(next);

    try {
      const data = next
        ? await bookmarkShowcase(slug)
        : await unbookmarkShowcase(slug);
      onChange?.(Boolean(data.bookmarked));
    } catch (err) {
      onChange?.(prev);
      toast.error(
        err.normalized?.message ||
          err.response?.data?.message ||
          "Could not update bookmark."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={busy}
      aria-pressed={bookmarked}
      aria-label={bookmarked ? "Remove bookmark" : "Bookmark showcase"}
      className={`inline-flex items-center gap-1.5 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender disabled:opacity-60 ${
        showLabel ? "px-4 py-2 text-xs font-medium" : "p-1.5"
      } ${
        bookmarked
          ? "border-velvet-lavender/45 bg-velvet-lavender/18 text-velvet-lavender"
          : "border-velvet-line/18 bg-velvet-surface/80 text-velvet-muted hover:text-velvet-lavender hover:border-velvet-lavender/35"
      }`}
    >
      <Bookmark
        className={`w-3.5 h-3.5 ${bookmarked ? "fill-current" : ""}`}
        aria-hidden="true"
      />
      {showLabel && <span>{bookmarked ? "Saved" : "Save"}</span>}
    </button>
  );
}

export default BookmarkButton;
