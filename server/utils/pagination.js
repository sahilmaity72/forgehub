// Shared pagination parser used by list endpoints to enforce safe bounds.
// Rejects non-string/non-number values (e.g. ?page[$ne]=1) to avoid NoSQL injection.
export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 12;
export const MAX_LIMIT = 50;

function parsePositiveInt(raw, fallback) {
  if (typeof raw !== "string" && typeof raw !== "number") return fallback;
  const parsed = Number.parseInt(String(raw), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return parsed;
}

export function parsePagination(query = {}, options = {}) {
  const defaultLimit = options.defaultLimit ?? DEFAULT_LIMIT;
  const maxLimit = options.maxLimit ?? MAX_LIMIT;

  const page = parsePositiveInt(query.page, DEFAULT_PAGE);
  const rawLimit = parsePositiveInt(query.limit, defaultLimit);
  const limit = Math.min(maxLimit, rawLimit);
  const skip = (page - 1) * limit;

  return { page, limit, skip };
}

export function clampPage(page, limit, { maxPage = 100, maxLimit = 24 } = {}) {
  const safeLimit = Math.min(maxLimit, parsePositiveInt(limit, DEFAULT_LIMIT));
  const safePage = Math.min(maxPage, parsePositiveInt(page, DEFAULT_PAGE));
  return {
    page: safePage,
    limit: safeLimit,
    skip: (safePage - 1) * safeLimit,
  };
}

export function totalPages(total, limit) {
  const safeTotal = Math.max(0, Number(total) || 0);
  const safeLimit = Math.max(1, Number(limit) || 1);
  return Math.ceil(safeTotal / safeLimit);
}
