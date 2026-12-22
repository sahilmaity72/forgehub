import { Search, X } from "lucide-react";
import { PROJECT_CATEGORIES } from "../../utils/projectUtils";

function ShowcaseFilters({
  searchValue,
  category,
  techValue,
  sort,
  onSearchChange,
  onTechChange,
  onChange,
  onClear,
  hasFilters,
}) {
  return (
    <div className="rounded-3xl border border-velvet-line/14 bg-velvet-card/65 p-4 sm:p-5 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="relative md:col-span-5">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-velvet-faint"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search showcase projects..."
            aria-label="Search showcase projects"
            className="w-full rounded-full bg-velvet-bg/80 border border-velvet-line/20 pl-10 pr-4 py-2 text-xs text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60"
          />
        </div>

        <select
          value={category}
          onChange={(e) => onChange("category", e.target.value)}
          aria-label="Filter by category"
          className="md:col-span-2 rounded-full bg-velvet-bg/80 border border-velvet-line/20 px-4 py-2 text-xs text-velvet-ink focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60"
        >
          <option value="">All categories</option>
          {PROJECT_CATEGORIES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={techValue}
          onChange={(e) => onTechChange(e.target.value)}
          placeholder="Tech (e.g. react,node)"
          aria-label="Filter by tech stack"
          className="md:col-span-3 rounded-full bg-velvet-bg/80 border border-velvet-line/20 px-4 py-2 text-xs font-mono text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60"
        />

        <select
          value={sort}
          onChange={(e) => onChange("sort", e.target.value)}
          aria-label="Sort showcases"
          className="md:col-span-2 rounded-full bg-velvet-bg/80 border border-velvet-line/20 px-4 py-2 text-xs text-velvet-ink focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60"
        >
          <option value="newest">Newest</option>
          <option value="popular">Most liked</option>
        </select>
      </div>

      {hasFilters && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/18 bg-velvet-surface hover:bg-velvet-elevated px-3 py-1 text-[11px] font-medium text-velvet-muted hover:text-velvet-ink transition-colors"
          >
            <X className="w-3 h-3" aria-hidden="true" />
            <span>Clear filters</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default ShowcaseFilters;
