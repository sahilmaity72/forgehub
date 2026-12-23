import { useState } from "react";
import { Bookmark } from "lucide-react";
import toast from "react-hot-toast";
import { bookmarkProject, unbookmarkProject } from "../../services/projectService";

function ProjectBookmarkButton({
  projectId,
  bookmarked = false,
  bookmarkCount = 0,
  showCount = false,
  onChange,
}) {
  const [busy, setBusy] = useState(false);

  async function handleToggle(event) {
    // Stop parent <Link> navigation when placed inside a ProjectCard.
    event.preventDefault();
    event.stopPropagation();
    if (busy || !projectId) return;

    const nextState = !bookmarked;
    const optimisticCount = Math.max(0, bookmarkCount + (nextState ? 1 : -1));
    if (onChange) onChange({ bookmarked: nextState, bookmarkCount: optimisticCount });

    setBusy(true);
    try {
      const res = nextState
        ? await bookmarkProject(projectId)
        : await unbookmarkProject(projectId);
      if (onChange) {
        onChange({
          bookmarked: Boolean(res.bookmarked),
          bookmarkCount: res.bookmarkCount ?? optimisticCount,
        });
      }
    } catch (err) {
      if (onChange) onChange({ bookmarked, bookmarkCount });
      toast.error(err.normalized?.message || "Could not update bookmark.");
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
      aria-label={bookmarked ? "Remove project bookmark" : "Bookmark project"}
      className={`inline-flex h-7 items-center justify-center gap-1 rounded-full border font-mono text-[11px] transition-colors disabled:opacity-50 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender ${
        showCount ? "px-2.5" : "w-7"
      } ${
        bookmarked
          ? "border-velvet-lavender/45 bg-velvet-lavender/15 text-velvet-lavender"
          : "border-velvet-line/18 bg-velvet-surface/80 text-velvet-muted hover:text-velvet-ink hover:border-velvet-line/35"
      }`}
    >
      <Bookmark
        className={`w-3 h-3 ${bookmarked ? "fill-current" : ""}`}
        aria-hidden="true"
      />
      {showCount && <span>{bookmarkCount}</span>}
    </button>
  );
}

export default ProjectBookmarkButton;
