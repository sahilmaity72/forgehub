import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, RotateCcw, Search, SlidersHorizontal, Users } from "lucide-react";
import { listDevelopers } from "../services/developerService";
import DeveloperCard from "../components/developers/DeveloperCard";
import Pagination from "../components/projects/Pagination";
import EmptyState from "../components/projects/EmptyState";
import SkillTagInput from "../components/profile/SkillTagInput";

const fieldClass =
  "w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 text-xs text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender";

function parseCsvParam(raw) {
  if (!raw) return [];
  return raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
}

function Developers() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(
    () => ({
      search: searchParams.get("search") || "",
      skills: parseCsvParam(searchParams.get("skills")),
      interests: parseCsvParam(searchParams.get("interests")),
      experienceLevel: searchParams.get("experienceLevel") || "",
      availability: searchParams.get("availability") || "",
      location: searchParams.get("location") || "",
      openToCollab: searchParams.get("openToCollab") === "true",
      lookingForTeammates: searchParams.get("lookingForTeammates") === "true",
      openSource: searchParams.get("openSource") === "true",
      page: Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1),
    }),
    [searchParams]
  );

  const [searchInput, setSearchInput] = useState(filters.search);
  const [prevSearch, setPrevSearch] = useState(filters.search);
  const [developers, setDevelopers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);

  if (filters.search !== prevSearch) {
    setPrevSearch(filters.search);
    setSearchInput(filters.search);
  }

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === filters.search) return undefined;
    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmed) next.set("search", trimmed);
      else next.delete("search");
      next.delete("page");
      setSearchParams(next, { replace: true });
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, filters.search, searchParams, setSearchParams]);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError("");
      }
    });

    const params = { page: filters.page, limit: 12 };
    if (filters.search) params.search = filters.search;
    if (filters.skills.length) params.skills = filters.skills.join(",");
    if (filters.interests.length) params.interests = filters.interests.join(",");
    if (filters.experienceLevel) params.experienceLevel = filters.experienceLevel;
    if (filters.availability) params.availability = filters.availability;
    if (filters.location) params.location = filters.location;
    if (filters.openToCollab) params.openToCollab = "true";
    if (filters.lookingForTeammates) params.lookingForTeammates = "true";
    if (filters.openSource) params.openSource = "true";

    listDevelopers(params, { signal: controller.signal })
      .then((data) => {
        setDevelopers(data.developers || []);
        setMeta({
          page: data.page || 1,
          total: data.total || 0,
          totalPages: data.totalPages || 0,
        });
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(err.normalized?.message || "Could not load developers.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [filters, reloadKey]);

  function updateParam(key, value) {
    const next = new URLSearchParams(searchParams);
    const serialized = Array.isArray(value)
      ? value.join(",")
      : typeof value === "boolean"
      ? value ? "true" : ""
      : value;
    if (serialized) next.set(key, serialized);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setSearchParams(next);
  }

  const hasFilters = Boolean(
    filters.search ||
      filters.skills.length ||
      filters.interests.length ||
      filters.experienceLevel ||
      filters.availability ||
      filters.location ||
      filters.openToCollab ||
      filters.lookingForTeammates ||
      filters.openSource
  );

  const extraFilterCount =
    (filters.skills.length || 0) +
    (filters.interests.length || 0) +
    (filters.experienceLevel ? 1 : 0) +
    (filters.availability ? 1 : 0) +
    (filters.location ? 1 : 0) +
    (filters.lookingForTeammates ? 1 : 0) +
    (filters.openSource ? 1 : 0);

  return (
    <main className="max-w-7xl mx-auto px-5 py-10 space-y-7">
      <header className="space-y-1.5">
        <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Network
        </p>
        <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-velvet-ink">
          Discover{" "}
          <span className="font-serif italic font-normal text-velvet-lavender">
            developers
          </span>
        </h1>
        <p className="text-sm text-velvet-muted">
          {loading
            ? "Finding builders..."
            : `${meta.total} discoverable developer${meta.total === 1 ? "" : "s"}`}
        </p>
      </header>

      <section aria-label="Developer filters" className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-velvet-faint" />
            <input
              id="dev-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, username, or headline..."
              aria-label="Search developers"
              className="w-full rounded-full bg-velvet-card/75 border border-velvet-line/18 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/50 transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-pressed={filters.openToCollab}
              onClick={() => updateParam("openToCollab", !filters.openToCollab)}
              className={`rounded-full border px-4 py-2.5 text-xs font-medium transition-colors ${
                filters.openToCollab
                  ? "border-velvet-lavender/50 bg-velvet-lavender text-velvet-lavender-ink font-semibold"
                  : "border-velvet-line/18 bg-velvet-card/75 text-velvet-body hover:text-velvet-ink hover:bg-velvet-elevated"
              }`}
            >
              Open to collab
            </button>

            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              aria-expanded={filtersOpen}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium transition-colors ${
                filtersOpen || extraFilterCount > 0
                  ? "border-velvet-lavender/45 bg-velvet-lavender/14 text-velvet-lavender"
                  : "border-velvet-line/18 bg-velvet-card/75 text-velvet-body hover:text-velvet-ink hover:bg-velvet-elevated"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Filters</span>
              {extraFilterCount > 0 && (
                <span className="rounded-full bg-velvet-lavender px-1.5 py-0.5 font-mono text-[10px] font-semibold text-velvet-lavender-ink leading-none">
                  {extraFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {filtersOpen && (
          <div className="fade-in rounded-3xl border border-velvet-line/16 bg-velvet-card/70 backdrop-blur-md p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label htmlFor="dev-level" className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle">
                  Experience
                </label>
                <select
                  id="dev-level"
                  value={filters.experienceLevel}
                  onChange={(e) => updateParam("experienceLevel", e.target.value)}
                  className={fieldClass}
                >
                  <option value="">All levels</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="dev-availability" className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle">
                  Availability
                </label>
                <select
                  id="dev-availability"
                  value={filters.availability}
                  onChange={(e) => updateParam("availability", e.target.value)}
                  className={fieldClass}
                >
                  <option value="">All</option>
                  <option value="available">Available</option>
                  <option value="limited">Limited</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="dev-location" className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle">
                  Location (public only)
                </label>
                <input
                  id="dev-location"
                  type="text"
                  value={filters.location}
                  onChange={(e) => updateParam("location", e.target.value)}
                  placeholder="City or country..."
                  className={fieldClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SkillTagInput
                id="dev-skills"
                label="Skills"
                tags={filters.skills}
                onChange={(next) => updateParam("skills", next)}
                placeholder="react, node.js, python..."
              />
              <SkillTagInput
                id="dev-interests"
                label="Interests"
                tags={filters.interests}
                onChange={(next) => updateParam("interests", next)}
                placeholder="ai-ml, devtools, web..."
              />
            </div>

            <div className="pt-3 border-t border-velvet-line/10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 text-xs text-velvet-body">
                {[
                  { key: "lookingForTeammates", label: "Looking for teammates" },
                  { key: "openSource", label: "Open source" },
                ].map((item) => (
                  <label key={item.key} className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={filters[item.key]}
                      onChange={(e) => updateParam(item.key, e.target.checked)}
                      className="w-4 h-4 rounded border-velvet-line/30 bg-velvet-bg accent-velvet-lavender"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>

              <button
                type="button"
                disabled={!hasFilters}
                onClick={() => {
                  setSearchInput("");
                  setSearchParams({});
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/20 bg-velvet-elevated px-3.5 py-1.5 text-xs font-medium text-velvet-body disabled:opacity-40"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Clear all</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {error ? (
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
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} aria-hidden="true" className="animate-pulse h-48 rounded-3xl border border-velvet-line/12 bg-velvet-card/55" />
          ))}
        </div>
      ) : developers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching developers"
          description="Try removing a filter or searching by a broader skill or keyword."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {developers.map((dev) => (
              <DeveloperCard key={dev._id} developer={dev} />
            ))}
          </div>
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onPageChange={(nextPage) => updateParam("page", String(nextPage))}
          />
        </>
      )}
    </main>
  );
}

export default Developers;
