// Pure ordering helpers for Kanban column positions (no DB, no req/res).
export const POSITION_GAP = 1000;
export const MIN_GAP = 1;

/**
 * Compute a numeric position for inserting a task at `index` inside a column.
 * `siblingPositions` must be sorted ascending and EXCLUDE the task being moved.
 */
export function positionForIndex(siblingPositions, index) {
  const list = Array.isArray(siblingPositions) ? siblingPositions : [];
  if (list.length === 0) return POSITION_GAP;

  const clamped = Math.max(0, Math.min(index, list.length));

  if (clamped === 0) {
    return list[0] / 2;
  }

  if (clamped >= list.length) {
    return list[list.length - 1] + POSITION_GAP;
  }

  return (list[clamped - 1] + list[clamped]) / 2;
}

/**
 * True when any two neighbours (or the first item and 0) are closer than MIN_GAP.
 */
export function needsRebalance(siblingPositions) {
  const list = Array.isArray(siblingPositions) ? siblingPositions : [];
  if (list.length === 0) return false;
  if (list[0] < MIN_GAP) return true;

  for (let i = 1; i < list.length; i += 1) {
    if (list[i] - list[i - 1] < MIN_GAP) return true;
  }

  return false;
}

/**
 * Return evenly spaced positions [1000, 2000, ..., count * 1000].
 */
export function rebalancedPositions(count) {
  if (!Number.isInteger(count) || count <= 0) return [];
  return Array.from({ length: count }, (_, i) => (i + 1) * POSITION_GAP);
}
