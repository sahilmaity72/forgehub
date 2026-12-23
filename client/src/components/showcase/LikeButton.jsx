import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Heart } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { likeShowcase, unlikeShowcase } from "../../services/showcaseService";

function LikeButton({ slug, liked = false, likeCount = 0, isOwner = false, onChange, size = "sm" }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);

  async function handleToggle(event) {
    event.preventDefault();
    event.stopPropagation();

    if (!user) {
      toast("Log in to like projects");
      navigate("/login", { state: { from: location } });
      return;
    }
    if (busy || isOwner) return;

    const prevLiked = liked;
    const prevCount = likeCount;
    const nextLiked = !prevLiked;
    const optimisticCount = Math.max(0, prevCount + (nextLiked ? 1 : -1));

    setBusy(true);
    onChange?.({ liked: nextLiked, likeCount: optimisticCount });

    try {
      const data = nextLiked ? await likeShowcase(slug) : await unlikeShowcase(slug);
      onChange?.({ liked: Boolean(data.liked), likeCount: Number(data.likeCount) || 0 });
    } catch (err) {
      onChange?.({ liked: prevLiked, likeCount: prevCount });
      toast.error(
        err.normalized?.message ||
          err.response?.data?.message ||
          "Could not update like."
      );
    } finally {
      setBusy(false);
    }
  }

  const padding = size === "md" ? "px-4 py-2 text-xs" : "px-2.5 py-1 text-[11px]";

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={busy || isOwner}
      title={isOwner ? "You can't like your own project" : undefined}
      aria-pressed={liked}
      aria-label={liked ? `Unlike showcase (${likeCount} likes)` : `Like showcase (${likeCount} likes)`}
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-rose disabled:opacity-60 ${padding} ${
        liked
          ? "border-velvet-rose/45 bg-velvet-rose/18 text-velvet-rose"
          : "border-velvet-line/18 bg-velvet-surface/80 text-velvet-muted hover:text-velvet-rose hover:border-velvet-rose/35"
      }`}
    >
      <Heart
        className={`w-3.5 h-3.5 ${liked ? "fill-current" : ""}`}
        aria-hidden="true"
      />
      <span>{likeCount}</span>
    </button>
  );
}

export default LikeButton;
