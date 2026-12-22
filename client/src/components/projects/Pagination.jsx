import { ChevronLeft, ChevronRight } from "lucide-react";

function Pagination({ page, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center gap-3 pt-4"
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="inline-flex items-center gap-1 rounded-full border border-velvet-line/20 bg-velvet-card/70 hover:bg-velvet-elevated px-4 py-2 text-xs font-medium text-velvet-body disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
      >
        <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Prev</span>
      </button>

      <span className="font-mono text-xs text-velvet-muted px-2">
        Page {page} of {totalPages}
      </span>

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="inline-flex items-center gap-1 rounded-full border border-velvet-line/20 bg-velvet-card/70 hover:bg-velvet-elevated px-4 py-2 text-xs font-medium text-velvet-body disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
      >
        <span>Next</span>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </nav>
  );
}

export default Pagination;
