import { useState } from "react";
import {
  AlertCircle,
  BadgeCheck,
  ExternalLink,
  GitBranch,
  GitFork,
  Scale,
  Star,
  Unlink,
} from "lucide-react";
import { formatRelativeTime, safeGithubUrl } from "../../utils/githubUtils";
import ConfirmDialog from "../projects/ConfirmDialog";
import GithubStatusNote from "./GithubStatusNote";
import LanguageBar from "./LanguageBar";

function ProjectRepoCard({
  repo,
  languages = [],
  verified = false,
  meta,
  error,
  isOwner = false,
  disconnecting = false,
  onDisconnect,
  onRetry,
  compact = false,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const safeUrl = safeGithubUrl(repo?.htmlUrl);

  return (
    <article className="rounded-3xl border border-velvet-line/16 bg-velvet-card/70 p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {safeUrl ? (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-base font-medium text-velvet-ink hover:text-velvet-lavender transition-colors min-w-0"
              >
                <GitBranch className="w-4 h-4 text-velvet-lavender shrink-0" aria-hidden="true" />
                <span className="truncate">{repo?.fullName || repo?.name}</span>
                <ExternalLink className="w-3.5 h-3.5 text-velvet-subtle shrink-0" aria-hidden="true" />
              </a>
            ) : (
              <span className="text-base font-medium text-velvet-ink truncate">
                {repo?.fullName || repo?.name}
              </span>
            )}

            {verified ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-velvet-lavender/35 bg-velvet-lavender/12 px-2.5 py-0.5 font-mono text-[10px] text-velvet-lavender">
                <BadgeCheck className="w-3 h-3" aria-hidden="true" />
                Verified on ForgeHub
              </span>
            ) : (
              <span className="rounded-full border border-velvet-line/18 bg-velvet-surface px-2.5 py-0.5 font-mono text-[10px] text-velvet-subtle">
                Repository link (not checked)
              </span>
            )}
          </div>
          {repo?.description && !compact && (
            <p className="text-sm leading-relaxed text-velvet-muted">
              {repo.description}
            </p>
          )}
        </div>

        {/* UI convenience only: real authorization is enforced on the server (403). */}
        {isOwner && onDisconnect && (
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-velvet-rose/30 bg-velvet-rose/10 hover:bg-velvet-rose/20 px-3.5 py-1.5 text-xs font-medium text-velvet-rose shrink-0 transition-colors"
          >
            <Unlink className="w-3 h-3" aria-hidden="true" />
            <span>Disconnect</span>
          </button>
        )}
      </div>

      <GithubStatusNote meta={meta} error={error} onRetry={onRetry} />

      <div className="flex flex-wrap gap-x-5 gap-y-2 font-mono text-xs text-velvet-muted">
        <span className="inline-flex items-center gap-1">
          <Star className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
          {repo?.stars ?? 0} stars
        </span>
        <span className="inline-flex items-center gap-1">
          <GitFork className="w-3.5 h-3.5" aria-hidden="true" />
          {repo?.forks ?? 0} forks
        </span>
        <span className="inline-flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
          {repo?.openIssues ?? 0} issues
        </span>
        {repo?.defaultBranch && !compact && (
          <span>branch: {repo.defaultBranch}</span>
        )}
        {repo?.license && !compact && (
          <span className="inline-flex items-center gap-1">
            <Scale className="w-3.5 h-3.5" aria-hidden="true" />
            {repo.license}
          </span>
        )}
        {repo?.pushedAt && (
          <time
            dateTime={repo.pushedAt}
            title={new Date(repo.pushedAt).toLocaleString()}
          >
            pushed {formatRelativeTime(repo.pushedAt)}
          </time>
        )}
      </div>

      {!compact && languages.length > 0 && (
        <div className="pt-2 border-t border-velvet-line/10">
          <LanguageBar languages={languages} />
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Disconnect repository?"
        description="This removes the connected GitHub repository from this project page."
        confirmLabel={disconnecting ? "Disconnecting..." : "Disconnect"}
        busy={disconnecting}
        onConfirm={async () => {
          await onDisconnect();
          setConfirmOpen(false);
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </article>
  );
}

export default ProjectRepoCard;
