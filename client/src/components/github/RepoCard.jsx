import { ExternalLink, GitFork, Star } from "lucide-react";
import { formatRelativeTime, safeGithubUrl } from "../../utils/githubUtils";

function RepoCard({ repo }) {
  const safeUrl = safeGithubUrl(repo.htmlUrl);
  const topics = Array.isArray(repo.topics) ? repo.topics : [];
  const visibleTopics = topics.slice(0, 3);
  const extraCount = topics.length - visibleTopics.length;
  const exactUpdated = repo.updatedAt ? new Date(repo.updatedAt).toLocaleString() : "";

  return (
    <article className="rounded-2xl border border-velvet-line/14 bg-velvet-card/65 p-5 flex flex-col justify-between gap-4 hover:border-velvet-line/28 transition-colors">
      <div className="space-y-2.5 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-2">
          {safeUrl ? (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-velvet-ink hover:text-velvet-lavender transition-colors min-w-0"
            >
              <span className="truncate">{repo.name}</span>
              <ExternalLink className="w-3 h-3 shrink-0 text-velvet-subtle" aria-hidden="true" />
            </a>
          ) : (
            <span className="text-sm font-medium text-velvet-ink truncate">{repo.name}</span>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            {repo.fork && (
              <span className="rounded-full border border-velvet-line/18 bg-velvet-surface px-2 py-0.5 font-mono text-[10px] text-velvet-subtle">
                Fork
              </span>
            )}
            {repo.archived && (
              <span className="rounded-full border border-velvet-rose/30 bg-velvet-rose/10 px-2 py-0.5 font-mono text-[10px] text-velvet-rose">
                Archived
              </span>
            )}
          </div>
        </div>

        {repo.description ? (
          <p className="text-xs leading-relaxed text-velvet-muted line-clamp-2">
            {repo.description}
          </p>
        ) : (
          <p className="text-xs text-velvet-faint">No description provided.</p>
        )}

        {visibleTopics.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {visibleTopics.map((topic) => (
              <span
                key={topic}
                className="rounded-full border border-velvet-line/14 bg-velvet-lavender/8 px-2 py-0.5 font-mono text-[10px] text-velvet-lavender"
              >
                {topic}
              </span>
            ))}
            {extraCount > 0 && (
              <span className="font-mono text-[10px] text-velvet-subtle px-1 py-0.5">
                +{extraCount}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-velvet-line/10 font-mono text-[11px] text-velvet-subtle">
        <div className="flex items-center gap-3">
          {repo.language && <span className="text-velvet-body">{repo.language}</span>}
          <span className="inline-flex items-center gap-1" aria-label={`${repo.stars} stars`}>
            <Star className="w-3 h-3 text-velvet-lavender" aria-hidden="true" />
            {repo.stars}
          </span>
          <span className="inline-flex items-center gap-1" aria-label={`${repo.forks} forks`}>
            <GitFork className="w-3 h-3" aria-hidden="true" />
            {repo.forks}
          </span>
        </div>
        {repo.updatedAt && (
          <time dateTime={repo.updatedAt} title={exactUpdated}>
            {formatRelativeTime(repo.updatedAt)}
          </time>
        )}
      </div>
    </article>
  );
}

export default RepoCard;
