import { ExternalLink, GitBranch } from "lucide-react";
import { safeExternalUrl } from "../../utils/imageUrl";

function ExternalLinks({ liveLink, githubRepo }) {
  const safeLive = safeExternalUrl(liveLink);
  const safeRepo = safeExternalUrl(githubRepo, { githubOnly: true });

  if (!safeLive && !safeRepo) return null;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {safeLive && (
        <a
          href={safeLive}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-2 font-mono text-xs font-semibold text-velvet-lavender-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-velvet-bg"
        >
          <span>Live demo</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      )}
      {safeRepo && (
        <a
          href={safeRepo}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-velvet-line/20 bg-velvet-surface hover:bg-velvet-elevated px-4 py-2 font-mono text-xs text-velvet-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
        >
          <GitBranch className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
          <span>Source code</span>
          <ExternalLink className="w-3 h-3 text-velvet-subtle" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

export default ExternalLinks;
