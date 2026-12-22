import { AlertCircle, Loader2 } from "lucide-react";
import RepoCard from "./RepoCard";
import GithubStatusNote from "./GithubStatusNote";

function RepoSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-2xl border border-velvet-line/12 bg-velvet-card/55 p-5 space-y-3"
    >
      <div className="h-4 w-1/2 rounded bg-velvet-elevated" />
      <div className="h-3 w-full rounded bg-velvet-elevated/80" />
      <div className="h-3 w-3/4 rounded bg-velvet-elevated/70" />
    </div>
  );
}

function RepoList({
  repos = [],
  sort,
  onSortChange,
  includeForks,
  onIncludeForksChange,
  hasMore,
  loading,
  loadingMore,
  error,
  meta,
  onLoadMore,
  onRetry,
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="gh-repo-sort" className="sr-only">
            Sort repositories
          </label>
          <select
            id="gh-repo-sort"
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            className="rounded-full border border-velvet-line/18 bg-velvet-surface px-3.5 py-1.5 text-xs text-velvet-ink focus:outline-none focus:border-velvet-lavender"
          >
            <option value="updated">Recently updated</option>
            <option value="pushed">Recently pushed</option>
            <option value="stars">Most starred</option>
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-velvet-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeForks}
              onChange={(e) => onIncludeForksChange(e.target.checked)}
              className="rounded border-velvet-line/30 accent-velvet-lavender"
            />
            <span>Include forks</span>
          </label>
        </div>
      </div>

      <GithubStatusNote meta={meta} error={error} onRetry={onRetry} />

      {error && error.code !== "RATE_LIMITED" && (
        <div
          role="alert"
          className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 p-5 flex flex-wrap items-center justify-between gap-3 text-xs text-velvet-rose"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            {error.message}
          </span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-3.5 py-1.5 text-xs font-semibold text-velvet-lavender-ink"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <RepoSkeleton key={i} />
          ))}
        </div>
      ) : !error && repos.length === 0 ? (
        <div className="rounded-2xl border border-velvet-line/14 bg-velvet-card/55 p-8 text-center text-xs text-velvet-muted">
          No public repositories found for this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {repos.map((repo) => (
            <RepoCard key={repo.id || repo.fullName} repo={repo} />
          ))}
        </div>
      )}

      {hasMore && !loading && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            disabled={loadingMore}
            onClick={onLoadMore}
            className="inline-flex items-center gap-2 rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-bg px-5 py-2 text-xs font-medium text-velvet-ink disabled:opacity-50 transition-colors"
          >
            {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            <span>{loadingMore ? "Loading..." : "Load more"}</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default RepoList;
