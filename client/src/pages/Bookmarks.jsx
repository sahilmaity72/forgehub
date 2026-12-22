import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Bookmark, Loader2 } from "lucide-react";
import { getMyBookmarks, getViewerState } from "../services/showcaseService";
import ShowcaseCard from "../components/showcase/ShowcaseCard";
import Pagination from "../components/projects/Pagination";
import EmptyState from "../components/projects/EmptyState";

function Bookmarks() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [skipped, setSkipped] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [likedSet, setLikedSet] = useState(() => new Set());

  useEffect(() => {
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
  }, [page, reloadKey]);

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
    <main className="max-w-6xl mx-auto px-5 py-12 space-y-8">
      <header className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-velvet-subtle">
          Saved collection
        </p>
        <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-velvet-ink">
          Your{" "}
          <span className="font-serif italic font-normal text-velvet-lavender">
            bookmarks
          </span>
        </h1>
      </header>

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
        <div
          role="alert"
          className="rounded-3xl border border-velvet-rose/35 bg-velvet-rose/10 p-8 text-center space-y-3"
        >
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
    </main>
  );
}

export default Bookmarks;
