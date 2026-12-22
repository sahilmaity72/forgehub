import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import toast from "react-hot-toast";

function ShareButton({ slug, title }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const shareUrl = `${window.location.origin}/showcase/${encodeURIComponent(slug)}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: title || "ForgeHub Showcase", url: shareUrl });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Showcase link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link. Copy the URL from your address bar.");
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/20 bg-velvet-surface hover:bg-velvet-elevated px-4 py-2 text-xs font-medium text-velvet-body hover:text-velvet-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
      ) : (
        <Share2 className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
      )}
      <span>{copied ? "Copied" : "Share"}</span>
    </button>
  );
}

export default ShareButton;
