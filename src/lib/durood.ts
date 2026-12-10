export interface DuroodFavouriteRow {
  user_id: string;
  durood_type_id: string;
}

/** Builds a deduplicated Set of favourited durood_type_ids for a single user. */
export function buildFavouritesSet(rows: Array<{ durood_type_id: string }>): Set<string> {
  return new Set(rows.map((r) => r.durood_type_id));
}

/** Filters favourite rows to a specific user_id (mirrors RLS isolation). */
export function filterUserFavourites(rows: DuroodFavouriteRow[], userId: string): Set<string> {
  return new Set(rows.filter((r) => r.user_id === userId).map((r) => r.durood_type_id));
}

/** Immutably toggles a durood_type_id in a user's favourites Set. */
export function applyFavouriteToggle(current: Set<string>, duroodTypeId: string): {
  next: Set<string>;
  action: 'insert' | 'delete';
} {
  const next = new Set(current);
  if (next.has(duroodTypeId)) {
    next.delete(duroodTypeId);
    return { next, action: 'delete' };
  }
  next.add(duroodTypeId);
  return { next, action: 'insert' };
}
