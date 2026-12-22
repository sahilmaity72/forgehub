import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, Plus, SearchX } from "lucide-react";
import { listProjects } from "../services/projectService";
import { useAuth } from "../context/AuthContext";
import ProjectFilters from "../components/projects/ProjectFilters";
import ProjectCard from "../components/projects/ProjectCard";
import Pagination from "../components/projects/Pagination";
import EmptyState from "../components/projects/EmptyState";
import ProfileNudge from "../components/matching/ProfileNudge";

function parseCsvParam(raw) {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

function ProjectSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-3xl border border-velvet-line/12 bg-velvet-card/55 p-6 space-y-4"
    >
      <div className="h-5 w-24 rounded-full bg-velvet-elevated" />
      <div className="h-5 w-3/4 rounded-md bg-velvet-elevated" />
      <div className="space-y-2">
        <div className="h-3.5 w-full rounded bg-velvet-elevated/80" />
        <div className="h-3.5 w-5/6 rounded bg-velvet-elevated/80" />
      </div>
      <div className="flex gap-2 pt-2">
        <div className="h-5 w-16 rounded-full bg-velvet-elevated/70" />
        <div className="h-5 w-20 rounded-full bg-velvet-elevated/70" />
      </div>
      <div className="pt-4 border-t border-velvet-line/10 flex justify-between">
        <div className="h-6 w-28 rounded-full bg-velvet-elevated/70" />
        <div className="h-4 w-12 rounded bg-velvet-elevated/70" />
      </div>
    </div>
  );
}

function Projects() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const hasNoSkills = !user?.skills?.length;

  // Derive active filter state straight from the URL query string.
  const filters = useMemo(
    () => ({
      search: searchParams.get("search") || "",
      category: searchParams.get("category") || "",
      status: searchParams.get("status") || "",
      difficulty: searchParams.get("difficulty") || "",
      skills: parseCsvParam(searchParams.get("skills")),
      tech: parseCsvParam(searchParams.get("tech")),
      teamSize: searchParams.get("teamSize") || "",
      sort: searchParams.get("sort") || "newest",
      page: Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1),
    }),
    [searchParams]
  );

  const [searchInput, setSearchInput] = useState(filters.search);
  const [prevSearch, setPrevSearch] = useState(filters.search);
  const [projects, setProjects] = useState([]);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Adjust local input state during render when URL search changes externally
  // (Back/Forward navigation or "Clear filters"), avoiding an extra effect cycle.
  if (filters.search !== prevSearch) {
    setPrevSearch(filters.search);
    setSearchInput(filters.search);
  }

  // Debounce search text by 400ms before updating the URL query string.
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === filters.search) return;

    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmed) next.set("search", trimmed);
      else next.delete("search");
      next.delete("page");
      setSearchParams(next, { replace: true });
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput, filters.search, searchParams, setSearchParams]);

  // Fetch projects whenever URL params change; AbortController cancels stale requests.
  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");

      const apiParams = {
        page: filters.page,
        limit: 12,
        sort: filters.sort,
      };
      if (filters.search) apiParams.search = filters.search;
      if (filters.category) apiParams.category = filters.category;
      if (filters.status) apiParams.status = filters.status;
      if (filters.difficulty) apiParams.difficulty = filters.difficulty;
      if (filters.skills.length) apiParams.skills = filters.skills.join(",");
      if (filters.tech.length) apiParams.tech = filters.tech.join(",");
      if (filters.teamSize) apiParams.teamSize = filters.teamSize;

      try {
        const data = await listProjects(apiParams, { signal: controller.signal });
        setProjects(data.projects || []);
        setMeta({
          page: data.page || 1,
          total: data.total || 0,
          totalPages: data.totalPages || 0,
        });
      } catch (err) {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") {
          return;
        }
        setError(
          err.normalized?.message ||
            err.response?.data?.message ||
            "Could not load projects."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    load();
    return () => controller.abort();
  }, [filters, reloadKey]);

  function handleFilterChange(key, value) {
    const next = new URLSearchParams(searchParams);
    const serialized = Array.isArray(value) ? value.join(",") : value;

    if (serialized && !(key === "sort" && serialized === "newest")) {
      next.set(key, serialized);
    } else {
      next.delete(key);
    }

    if (key !== "page") next.delete("page");
    setSearchParams(next);
  }

  function handleClear() {
    setSearchInput("");
    setSearchParams({});
  }

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.category ||
      filters.status ||
      filters.difficulty ||
      filters.skills.length ||
      filters.tech.length ||
      filters.teamSize ||
      filters.sort !== "newest"
  );

  return (
    <main className="max-w-6xl mx-auto px-5 py-12 space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1.5">
          <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
            Discover
          </p>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-velvet-ink">
            Explore{" "}
            <span className="font-serif italic font-normal text-velvet-lavender">
              projects
            </span>
          </h1>
          <p className="text-sm text-velvet-muted">
            {loading
              ? "Searching open teams..."
              : `${meta.total} project${meta.total === 1 ? "" : "s"} found`}
          </p>
        </div>

        <Link
          to="/projects/new"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2.5 text-xs font-semibold text-velvet-lavender-ink shrink-0 shadow-lg shadow-velvet-glow/20 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-velvet-bg"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Create project</span>
        </Link>
      </header>

      <ProjectFilters
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        filters={filters}
        onFilterChange={handleFilterChange}
        onClear={handleClear}
        hasActiveFilters={hasActiveFilters}
      />

      {hasNoSkills && <ProfileNudge />}

      {error ? (
        <div
          role="alert"
          className="rounded-3xl border border-velvet-rose/35 bg-velvet-rose/10 p-8 text-center space-y-3"
        >
          <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" />
          <p className="text-sm text-velvet-rose">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink transition-colors"
          >
            Try again
          </button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <ProjectSkeleton key={idx} />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={hasActiveFilters ? "No matching projects" : "No projects yet"}
          description={
            hasActiveFilters
              ? "Try loosening your filters or clearing the search term."
              : "Be the first builder to launch a project and invite teammates."
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={handleClear}
                className="rounded-full border border-velvet-line/25 bg-velvet-elevated hover:bg-velvet-card px-5 py-2 text-xs font-medium text-velvet-ink transition-colors"
              >
                Clear filters
              </button>
            ) : (
              <Link
                to="/projects/new"
                className="inline-flex items-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink transition-colors"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Create project</span>
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((project) => (
              <ProjectCard key={project._id} project={project} />
            ))}
          </div>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onPageChange={(nextPage) => handleFilterChange("page", String(nextPage))}
          />
        </>
      )}
    </main>
  );
}

export default Projects;
