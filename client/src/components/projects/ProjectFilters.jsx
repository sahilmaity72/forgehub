import { RotateCcw, Search } from "lucide-react";
import {
  PROJECT_CATEGORIES,
  PROJECT_DIFFICULTIES,
  PROJECT_SORTS,
  PROJECT_STATUSES,
} from "../../utils/projectUtils";
import SkillTagInput from "../profile/SkillTagInput";

const fieldClass =
  "w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 text-xs text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60";

function ProjectFilters({
  searchValue,
  onSearchChange,
  filters,
  onFilterChange,
  onClear,
  hasActiveFilters,
}) {
  return (
    <section
      aria-label="Project filters"
      className="rounded-3xl border border-velvet-line/14 bg-velvet-card/65 backdrop-blur-md p-5 sm:p-6 space-y-5"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
        <div className="md:col-span-5 space-y-1">
          <label
            htmlFor="filter-search"
            className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
          >
            Search
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-velvet-faint"
            />
            <input
              id="filter-search"
              type="search"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search name or description..."
              className={`${fieldClass} pl-9`}
            />
          </div>
        </div>

        <div className="md:col-span-2 space-y-1">
          <label
            htmlFor="filter-category"
            className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
          >
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => onFilterChange("category", e.target.value)}
            className={fieldClass}
          >
            <option value="">All</option>
            {PROJECT_CATEGORIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2 space-y-1">
          <label
            htmlFor="filter-status"
            className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
          >
            Status
          </label>
          <select
            id="filter-status"
            value={filters.status}
            onChange={(e) => onFilterChange("status", e.target.value)}
            className={fieldClass}
          >
            <option value="">All</option>
            {PROJECT_STATUSES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 space-y-1">
          <label
            htmlFor="filter-difficulty"
            className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
          >
            Difficulty
          </label>
          <select
            id="filter-difficulty"
            value={filters.difficulty}
            onChange={(e) => onFilterChange("difficulty", e.target.value)}
            className={fieldClass}
          >
            <option value="">All</option>
            {PROJECT_DIFFICULTIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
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

      <div className="pt-3 border-t border-velvet-line/10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 text-xs text-velvet-body cursor-pointer select-none">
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

          <div className="flex items-center gap-2">
            <label
              htmlFor="filter-sort"
              className="font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
            >
              Sort
            </label>
            <select
              id="filter-sort"
              value={filters.sort}
              onChange={(e) => onFilterChange("sort", e.target.value)}
              className="rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3 py-1.5 text-xs text-velvet-ink focus:outline-none focus:border-velvet-lavender"
            >
              {PROJECT_SORTS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={onClear}
          disabled={!hasActiveFilters}
          className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-bg px-3.5 py-1.5 text-xs font-medium text-velvet-body disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          <span>Clear filters</span>
        </button>
      </div>
    </section>
  );
}

export default ProjectFilters;
