import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, Bookmark, Loader2 } from "lucide-react";
import { getMyBookmarks, getViewerState } from "../services/showcaseService";
import { listSavedProjects } from "../services/projectService";
import ShowcaseCard from "../components/showcase/ShowcaseCard";
import ProjectCard from "../components/projects/ProjectCard";
import Pagination from "../components/projects/Pagination";
import EmptyState from "../components/projects/EmptyState";

function Bookmarks() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") === "showcases" ? "showcases" : "projects";

  // Independent state per tab: Projects
  const [projects, setProjects] = useState([]);
  const [projPage, setProjPage] = useState(1);
  const [projTotalPages, setProjTotalPages] = useState(1);
  const [projSkipped, setProjSkipped] = useState(0);
  const [projLoading, setProjLoading] = useState(true);
  const [projError, setProjError] = useState("");
  const [projReloadKey, setProjReloadKey] = useState(0);

  // Independent state per tab: Showcases (preserved from Phase 11)
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [skipped, setSkipped] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [likedSet, setLikedSet] = useState(() => new Set());

  useEffect(() => {
    if (activeTab !== "projects") return undefined;
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setProjLoading(true);
        setProjError("");
      }
    });

    listSavedProjects({ page: projPage, limit: 12 }, { signal: controller.signal })
      .then((data) => {
        setProjects(data.projects || []);
        setProjSkipped(data.skipped || 0);
        setProjTotalPages(data.totalPages || 1);
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setProjError(err.normalized?.message || "Could not load saved projects.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setProjLoading(false);
      });

    return () => controller.abort();
  }, [activeTab, projPage, projReloadKey]);

  useEffect(() => {
    if (activeTab !== "showcases") return undefined;
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError("");
      }
    });

    getMyBookmarks({ page, limit: 12 }, { signal: controller.signal })
      .then((data) => {
        setItems(data.items || []);
        setSkipped(data.skipped || 0);
        setTotalPages(data.totalPages || 1);
        const slugs = (data.items || []).map((item) => item.slug);
        if (slugs.length > 0) {
          getViewerState(slugs, { signal: controller.signal })
            .then((state) => setLikedSet(new Set(state.liked || [])))
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(err.normalized?.message || "Could not load your bookmarks.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [activeTab, page, reloadKey]);

  function switchTab(nextTab) {
    setSearchParams(nextTab === "showcases" ? { tab: "showcases" } : {}, { replace: true });
  }

  function handleProjectBookmarkChange(projectId, next) {
    if (!next.bookmarked) {
      setProjects((prev) => prev.filter((p) => p._id !== projectId));
    }
  }

  function handleBookmarkChange(slug, bookmarked) {
    if (!bookmarked) {
      setItems((prev) => prev.filter((item) => item.slug !== slug));
    }
  }

  function handleLikeChange(slug, { liked, likeCount }) {
    setLikedSet((prev) => {
      const next = new Set(prev);
      if (liked) next.add(slug);
      else next.delete(slug);
      return next;
    });
    setItems((prev) =>
      prev.map((item) => (item.slug === slug ? { ...item, likeCount } : item))
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-5 py-10 space-y-8">
      <header className="space-y-4">
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-velvet-subtle">
            Saved collection
          </p>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-velvet-ink">
            Your{" "}
            <span className="font-serif italic font-normal text-velvet-lavender">
              bookmarks
            </span>
          </h1>
        </div>

        <div role="tablist" aria-label="Bookmark categories" className="inline-flex rounded-full border border-velvet-line/16 bg-velvet-card/70 p-1">
          {[
            { id: "projects", label: "Projects" },
            { id: "showcases", label: "Showcases" },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => switchTab(tab.id)}
                className={`rounded-full px-5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-velvet-lavender text-velvet-lavender-ink"
                    : "text-velvet-muted hover:text-velvet-ink"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {activeTab === "projects" ? (
        <section role="tabpanel" aria-label="Saved projects" className="space-y-6">
          {projSkipped > 0 && (
            <p className="rounded-2xl border border-velvet-line/14 bg-velvet-surface/80 px-4 py-2.5 text-xs text-velvet-muted">
              {projSkipped} saved {projSkipped === 1 ? "project is" : "projects are"} no longer available and hidden from this list.
            </p>
          )}

          {projLoading ? (
            <div className="min-h-60 flex flex-col items-center justify-center gap-3 text-velvet-muted">
              <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" aria-hidden="true" />
              <p className="text-sm">Loading saved projects...</p>
            </div>
          ) : projError ? (
            <div role="alert" className="rounded-3xl border border-velvet-rose/35 bg-velvet-rose/10 p-8 text-center space-y-3">
              <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" aria-hidden="true" />
              <p className="text-sm text-velvet-rose">{projError}</p>
              <button
                type="button"
                onClick={() => setProjReloadKey((k) => k + 1)}
                className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
              >
                Try again
              </button>
            </div>
          ) : projects.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="No saved projects yet"
              description="Bookmark projects from Explore to keep track of teams you want to join."
              action={
                <Link
                  to="/projects"
                  className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
                >
                  Explore projects
                </Link>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {projects.map((project) => (
                  <ProjectCard
                    key={project._id}
                    project={project}
                    onBookmarkChange={handleProjectBookmarkChange}
                  />
                ))}
              </div>
              <Pagination
                page={projPage}
                totalPages={projTotalPages}
                onPageChange={setProjPage}
              />
            </>
          )}
        </section>
      ) : (
        <section role="tabpanel" aria-label="Saved showcases" className="space-y-6">
          {skipped > 0 && (
            <p className="rounded-2xl border border-velvet-line/14 bg-velvet-surface/80 px-4 py-2.5 text-xs text-velvet-muted">
              {skipped} saved {skipped === 1 ? "showcase is" : "showcases are"} no longer published and hidden from this list.
            </p>
          )}

          {loading ? (
            <div className="min-h-60 flex flex-col items-center justify-center gap-3 text-velvet-muted">
              <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" aria-hidden="true" />
              <p className="text-sm">Loading bookmarks...</p>
            </div>
          ) : error ? (
            <div role="alert" className="rounded-3xl border border-velvet-rose/35 bg-velvet-rose/10 p-8 text-center space-y-3">
              <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" aria-hidden="true" />
              <p className="text-sm text-velvet-rose">{error}</p>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
              >
                Try again
              </button>
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="No bookmarks yet"
              description="Save projects from the public showcase gallery to revisit them anytime."
              action={
                <Link
                  to="/showcase"
                  className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
                >
                  Explore showcases
                </Link>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {items.map((item) => (
                  <ShowcaseCard
                    key={item.slug}
                    item={item}
                    liked={likedSet.has(item.slug)}
                    bookmarked
                    onLikeChange={(next) => handleLikeChange(item.slug, next)}
                    onBookmarkChange={(next) => handleBookmarkChange(item.slug, next)}
                  />
                ))}
              </div>
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </>
          )}
        </section>
      )}
    </main>
  );
}

export default Bookmarks;
