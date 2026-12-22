import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, GitBranch, Loader2 } from "lucide-react";
import { getGithubRepos, getGithubUser } from "../../services/githubService";
import { extractGithubError } from "../../utils/githubUtils";
import GithubProfileCard from "./GithubProfileCard";
import GithubStatusNote from "./GithubStatusNote";
import LanguageBar from "./LanguageBar";
import RepoList from "./RepoList";

// Lazy-loads GitHub data ONLY once this section scrolls into view so quick
// profile visits never waste GitHub API quota unnecessarily.
function GithubProfileSection({ username, linked = false, isOwnProfile = false }) {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);

  const [ghUser, setGhUser] = useState(null);
  const [userMeta, setUserMeta] = useState(null);
  const [userLoading, setUserLoading] = useState(false);
  const [userError, setUserError] = useState(null);

  const [repos, setRepos] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [repoMeta, setRepoMeta] = useState(null);
  const [sort, setSort] = useState("updated");
  const [includeForks, setIncludeForks] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [reposLoading, setReposLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [reposError, setReposError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!username || inView) return undefined;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      queueMicrotask(() => setInView(true));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "120px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [username, inView]);

  // Fetch GitHub profile once visible (AbortController guards against rapid username changes).
  useEffect(() => {
    if (!username || !inView) return undefined;
    const controller = new AbortController();

    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setUserLoading(true);
        setUserError(null);
      }
    });

    getGithubUser(username, { signal: controller.signal })
      .then((data) => {
        setGhUser(data.user || null);
        setUserMeta(data.meta || null);
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setUserError(extractGithubError(err, "Could not load GitHub profile."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setUserLoading(false);
      });

    return () => controller.abort();
  }, [username, inView, reloadKey]);

  // Fetch repositories cleanly with AbortController race protection.
  useEffect(() => {
    if (!username || !inView) return undefined;
    const controller = new AbortController();
    const isLoadMore = page > 1;

    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        if (isLoadMore) setLoadingMore(true);
        else setReposLoading(true);
        setReposError(null);
      }
    });

    getGithubRepos(
      username,
      { sort, page, perPage: 6, forks: includeForks ? "true" : "false" },
      { signal: controller.signal }
    )
      .then((data) => {
        setRepos((prev) =>
          isLoadMore ? [...prev, ...(data.repos || [])] : data.repos || []
        );
        if (!isLoadMore) setLanguages(data.languages || []);
        setRepoMeta(data.meta || null);
        setHasMore(Boolean(data.hasMore));
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setReposError(extractGithubError(err, "Could not load repositories."));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setReposLoading(false);
          setLoadingMore(false);
        }
      });

    return () => controller.abort();
  }, [username, inView, sort, page, includeForks, reloadKey]);

  if (!username) {
    return (
      <section className="rounded-3xl border border-velvet-line/14 bg-velvet-card/60 p-7 text-center space-y-3">
        <GitBranch className="w-7 h-7 text-velvet-subtle mx-auto" aria-hidden="true" />
        <h2 className="text-base font-medium text-velvet-ink">
          No GitHub profile linked yet
        </h2>
        <p className="text-xs text-velvet-muted">
          {isOwnProfile
            ? "Add your GitHub username so teammates can see your public repos and languages."
            : "This developer hasn't added a GitHub username yet."}
        </p>
        {isOwnProfile && (
          <Link
            to="/profile/edit"
            className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
          >
            Add GitHub username
          </Link>
        )}
      </section>
    );
  }

  return (
    <section ref={sectionRef} aria-labelledby="github-section-heading" className="space-y-5">
      <h2
        id="github-section-heading"
        className="font-mono text-xs uppercase tracking-widest text-velvet-subtle"
      >
        GitHub
      </h2>

      {!inView ? (
        <div className="rounded-3xl border border-velvet-line/14 bg-velvet-card/50 p-6 flex items-center justify-between gap-4">
          <p className="text-xs text-velvet-muted">
            Scroll here or click to load GitHub data for @{username}.
          </p>
          <button
            type="button"
            onClick={() => setInView(true)}
            className="rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-bg px-4 py-1.5 text-xs font-medium text-velvet-ink"
          >
            Load GitHub
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <GithubStatusNote
            meta={userMeta}
            error={userError}
            onRetry={() => setReloadKey((k) => k + 1)}
          />

          {userLoading ? (
            <div className="rounded-3xl border border-velvet-line/14 bg-velvet-card/60 p-8 flex items-center justify-center gap-2 text-xs text-velvet-muted">
              <Loader2 className="w-4 h-4 animate-spin text-velvet-lavender" aria-hidden="true" />
              <span>Loading GitHub profile...</span>
            </div>
          ) : userError && userError.code !== "RATE_LIMITED" ? (
            <div
              role="alert"
              className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 p-5 flex items-center gap-2 text-xs text-velvet-rose"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{userError.message}</span>
            </div>
          ) : (
            <GithubProfileCard ghUser={ghUser} linked={linked} />
          )}

          {languages.length > 0 && (
            <div className="rounded-2xl border border-velvet-line/14 bg-velvet-card/60 p-5 space-y-2.5">
              <h3 className="font-mono text-[11px] uppercase tracking-wider text-velvet-subtle">
                Top languages
              </h3>
              <LanguageBar languages={languages} />
            </div>
          )}

          <RepoList
            repos={repos}
            sort={sort}
            onSortChange={(nextSort) => {
              setSort(nextSort);
              setPage(1);
            }}
            includeForks={includeForks}
            onIncludeForksChange={(nextVal) => {
              setIncludeForks(nextVal);
              setPage(1);
            }}
            hasMore={hasMore}
            loading={reposLoading}
            loadingMore={loadingMore}
            error={reposError}
            meta={repoMeta}
            onLoadMore={() => setPage((p) => p + 1)}
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        </div>
      )}
    </section>
  );
}

export default GithubProfileSection;
