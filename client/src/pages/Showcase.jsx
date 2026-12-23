import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, Compass, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getViewerState, listShowcases } from "../services/showcaseService";
import ShowcaseFilters from "../components/showcase/ShowcaseFilters";
import ShowcaseCard from "../components/showcase/ShowcaseCard";
import Pagination from "../components/projects/Pagination";
import EmptyState from "../components/projects/EmptyState";

function ShowcaseSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-3xl border border-velvet-line/12 bg-velvet-card/60 overflow-hidden animate-pulse"
        >
          <div className="aspect-video bg-velvet-surface" />
          <div className="p-5 space-y-3">
            <div className="h-5 w-2/3 rounded bg-velvet-elevated" />
            <div className="h-3 w-full rounded bg-velvet-elevated" />
            <div className="h-3 w-4/5 rounded bg-velvet-elevated" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Showcase() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => {
    const rawPage = Number(searchParams.get("page"));
    return {
      q: searchParams.get("q") || "",
      category: searchParams.get("category") || "",
      tech: searchParams.get("tech") || "",
      sort: searchParams.get("sort") === "popular" ? "popular" : "newest",
      page: Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1,
    };
  }, [searchParams]);

  // Adjust local input state during render when URL changes (avoids setState in effect).
  const [searchInput, setSearchInput] = useState(filters.q);
  const [prevUrlQ, setPrevUrlQ] = useState(filters.q);
  if (filters.q !== prevUrlQ) {
    setPrevUrlQ(filters.q);
    setSearchInput(filters.q);
  }

  const [techInput, setTechInput] = useState(filters.tech);
  const [prevUrlTech, setPrevUrlTech] = useState(filters.tech);
  if (filters.tech !== prevUrlTech) {
    setPrevUrlTech(filters.tech);
    setTechInput(filters.tech);
  }

  const [items, setItems] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [likedSet, setLikedSet] = useState(() => new Set());
  const [bookmarkedSet, setBookmarkedSet] = useState(() => new Set());

  function updateParams(patch) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (value === "" || value === null || value === undefined || (key === "sort" && value === "newest") || (key === "page" && value <= 1)) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    }
    setSearchParams(next, { replace: true });
  }

  // Debounce search text into the URL query string without needing eslint-disable.
  useEffect(() => {
    if (searchInput === filters.q) return undefined;
    const timer = setTimeout(() => {
      const nextValue = searchInput.trim();
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextValue) next.set("q", nextValue);
          else next.delete("q");
          next.delete("page");
          return next;
        },
        { replace: true }
      );
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, filters.q, setSearchParams]);

  // Debounce tech filter into the URL query string.
  useEffect(() => {
    if (techInput === filters.tech) return undefined;
    const timer = setTimeout(() => {
      const nextValue = techInput.trim().toLowerCase();
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextValue) next.set("tech", nextValue);
          else next.delete("tech");
          next.delete("page");
          return next;
        },
        { replace: true }
      );
    }, 350);
    return () => clearTimeout(timer);
  }, [techInput, filters.tech, setSearchParams]);

  // Fetch public showcase list (identical for all visitors).
  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError("");
      }
    });

    const params = { page: filters.page, limit: 12, sort: filters.sort };
    if (filters.q) params.q = filters.q;
    if (filters.category) params.category = filters.category;
    if (filters.tech) params.tech = filters.tech;

    listShowcases(params, { signal: controller.signal })
      .then((data) => {
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(err.normalized?.message || "Could not load showcase gallery.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [filters, reloadKey]);

  // Fetch personal liked/bookmarked state separately so public responses stay cacheable.
  useEffect(() => {
    if (!user || items.length === 0) return undefined;
    const controller = new AbortController();
    const slugs = items.map((item) => item.slug);
    getViewerState(slugs, { signal: controller.signal })
      .then((data) => {
        setLikedSet(new Set(data.liked || []));
        setBookmarkedSet(new Set(data.bookmarked || []));
      })
      .catch(() => {});
    return () => controller.abort();
  }, [user, items]);

  const activeLiked = user ? likedSet : new Set();
  const activeBookmarked = user ? bookmarkedSet : new Set();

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

  function handleBookmarkChange(slug, bookmarked) {
    setBookmarkedSet((prev) => {
      const next = new Set(prev);
      if (bookmarked) next.add(slug);
      else next.delete(slug);
      return next;
    });
  }

  const hasFilters = Boolean(
    filters.q || filters.category || filters.tech || filters.sort !== "newest"
  );

  return (
    <main className="max-w-7xl mx-auto px-5 py-10 space-y-8">
      <header className="space-y-3 max-w-2xl">
        <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.18em] text-velvet-subtle">
          <Sparkles className="w-3.5 h-3.5 text-velvet-rose" aria-hidden="true" />
          <span>Public gallery</span>
        </p>
        <h1 className="text-4xl sm:text-5xl font-medium tracking-tight text-velvet-ink">
          Shipped by ForgeHub{" "}
          <span className="font-serif italic font-normal text-velvet-lavender">
            teams
          </span>
        </h1>
        <p className="text-sm sm:text-base text-velvet-muted leading-relaxed">
          Explore completed developer builds, inspect their stacks, and save your favorites.
        </p>
      </header>

      <ShowcaseFilters
        searchValue={searchInput}
        category={filters.category}
        techValue={techInput}
        sort={filters.sort}
        onSearchChange={setSearchInput}
        onTechChange={setTechInput}
        onChange={(key, value) => updateParams({ [key]: value, page: 1 })}
        onClear={() => {
          setSearchInput("");
          setTechInput("");
          setSearchParams({}, { replace: true });
        }}
        hasFilters={hasFilters}
      />

      {!loading && !error && total > 0 && (
        <p className="font-mono text-xs text-velvet-subtle">
          {total} {total === 1 ? "project" : "projects"}
        </p>
      )}

      {error ? (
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
      ) : loading ? (
        <ShowcaseSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Compass}
          title={
            hasFilters
              ? "No showcases match those filters"
              : "No published showcases yet"
          }
          description={
            hasFilters
              ? "Try broadening your search, tech stack, or category filter."
              : "Once a team completes a project and publishes its showcase, it will appear here."
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setTechInput("");
                  setSearchParams({}, { replace: true });
                }}
                className="rounded-full border border-velvet-line/25 bg-velvet-elevated hover:bg-velvet-card px-5 py-2 text-xs font-medium text-velvet-ink"
              >
                Clear filters
              </button>
            ) : null
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((item) => (
              <ShowcaseCard
                key={item.slug}
                item={item}
                liked={activeLiked.has(item.slug)}
                bookmarked={activeBookmarked.has(item.slug)}
                onLikeChange={(next) => handleLikeChange(item.slug, next)}
                onBookmarkChange={(next) => handleBookmarkChange(item.slug, next)}
              />
            ))}
          </div>

          <Pagination
            page={filters.page}
            totalPages={totalPages}
            onPageChange={(nextPage) => updateParams({ page: nextPage })}
          />
        </>
      )}
    </main>
  );
}

export default Showcase;
