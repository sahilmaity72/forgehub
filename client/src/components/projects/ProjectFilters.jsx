import { useState } from "react";
import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import {
  PROJECT_CATEGORIES,
  PROJECT_DIFFICULTIES,
  PROJECT_SORTS,
  PROJECT_STATUSES,
  formatCategory,
} from "../../utils/projectUtils";
import SkillTagInput from "../profile/SkillTagInput";

const fieldClass =
  "w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 text-xs text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/50 transition-colors";

function ProjectFilters({
  searchValue,
  onSearchChange,
  filters,
  onFilterChange,
  onClear,
  hasActiveFilters,
}) {
  const [expanded, setExpanded] = useState(false);

  const extraFilterCount =
    (filters.status ? 1 : 0) +
    (filters.difficulty ? 1 : 0) +
    (filters.skills?.length || 0) +
    (filters.tech?.length || 0) +
    (filters.teamSize === "open" ? 1 : 0);

  const activeChips = [];
  if (filters.category) {
    activeChips.push({
      key: "category",
      label: formatCategory(filters.category),
      onRemove: () => onFilterChange("category", ""),
    });
  }
  if (filters.status) {
    activeChips.push({
      key: "status",
      label: filters.status,
      onRemove: () => onFilterChange("status", ""),
    });
  }
  if (filters.difficulty) {
    activeChips.push({
      key: "difficulty",
      label: filters.difficulty,
      onRemove: () => onFilterChange("difficulty", ""),
    });
  }
  if (filters.teamSize === "open") {
    activeChips.push({
      key: "teamSize",
      label: "Open slots",
      onRemove: () => onFilterChange("teamSize", ""),
    });
  }
  for (const s of filters.skills || []) {
    activeChips.push({
      key: `skill-${s}`,
      label: s,
      onRemove: () =>
        onFilterChange(
          "skills",
          filters.skills.filter((item) => item !== s)
        ),
    });
  }
  for (const t of filters.tech || []) {
    activeChips.push({
      key: `tech-${t}`,
      label: t,
      onRemove: () =>
        onFilterChange(
          "tech",
          filters.tech.filter((item) => item !== t)
        ),
    });
  }

  return (
    <section aria-label="Project filters" className="space-y-3.5">
      {/* Minimal single-row bar: Search + Sort + Collapsible Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-velvet-faint"
          />
          <input
            id="filter-search"
            type="search"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search projects, skills, or technologies..."
            aria-label="Search projects"
            className="w-full rounded-full bg-velvet-card/75 border border-velvet-line/18 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/50 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            id="filter-sort"
            value={filters.sort}
            onChange={(e) => onFilterChange("sort", e.target.value)}
            aria-label="Sort projects"
            className="rounded-full bg-velvet-card/75 border border-velvet-line/18 px-3.5 py-2.5 text-xs font-medium text-velvet-ink focus:outline-none focus:border-velvet-lavender transition-colors"
          >
            {PROJECT_SORTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium transition-colors ${
              expanded || extraFilterCount > 0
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

      {/* One-click horizontal category chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => onFilterChange("category", "")}
          aria-pressed={!filters.category}
          className={`shrink-0 rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
            !filters.category
              ? "border-velvet-lavender/50 bg-velvet-lavender text-velvet-lavender-ink font-semibold"
              : "border-velvet-line/14 bg-velvet-card/55 text-velvet-muted hover:text-velvet-ink"
          }`}
        >
          All
        </button>
        {PROJECT_CATEGORIES.map((item) => {
          const active = filters.category === item.value;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onFilterChange("category", active ? "" : item.value)}
              aria-pressed={active}
              className={`shrink-0 rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
                active
                  ? "border-velvet-lavender/50 bg-velvet-lavender text-velvet-lavender-ink font-semibold"
                  : "border-velvet-line/14 bg-velvet-card/55 text-velvet-muted hover:text-velvet-ink"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Expandable advanced filters drawer */}
      {expanded && (
        <div className="fade-in rounded-3xl border border-velvet-line/16 bg-velvet-card/70 backdrop-blur-md p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="space-y-1">
              <label htmlFor="filter-status" className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle">
                Status
              </label>
              <select
                id="filter-status"
                value={filters.status}
                onChange={(e) => onFilterChange("status", e.target.value)}
                className={fieldClass}
              >
                <option value="">All statuses</option>
                {PROJECT_STATUSES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="filter-difficulty" className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle">
                Difficulty
              </label>
              <select
                id="filter-difficulty"
                value={filters.difficulty}
                onChange={(e) => onFilterChange("difficulty", e.target.value)}
                className={fieldClass}
              >
                <option value="">All levels</option>
                {PROJECT_DIFFICULTIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-velvet-body cursor-pointer select-none pb-2">
              <input
                type="checkbox"
                checked={filters.teamSize === "open"}
                onChange={(e) =>
                  onFilterChange("teamSize", e.target.checked ? "open" : "")
                }
                className="w-4 h-4 rounded border-velvet-line/30 bg-velvet-bg accent-velvet-lavender"
              />
              <span>Open slots only</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SkillTagInput
              id="filter-skills"
              label="Required skills"
              tags={filters.skills}
              onChange={(next) => onFilterChange("skills", next)}
              placeholder="react, python..."
            />
            <SkillTagInput
              id="filter-tech"
              label="Technologies"
              tags={filters.tech}
              onChange={(next) => onFilterChange("tech", next)}
              placeholder="mongodb, tailwindcss..."
            />
          </div>
        </div>
      )}

      {/* Active filter chips with one-click remove */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex items-center gap-1 rounded-full border border-velvet-lavender/30 bg-velvet-lavender/10 hover:bg-velvet-lavender/20 px-2.5 py-0.5 font-mono text-[11px] text-velvet-lavender capitalize transition-colors"
            >
              <span>{chip.label}</span>
              <X className="w-3 h-3" aria-hidden="true" />
            </button>
          ))}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] text-velvet-muted hover:text-velvet-ink transition-colors"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Clear all</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export default ProjectFilters;
