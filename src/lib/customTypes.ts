import { parsePositiveInteger } from './validation';

export interface ManageableType {
  id: string;
  user_id: string | null;
  is_system: boolean;
  archived_at?: string | null;
}

export function canManageCustomType(
  item: ManageableType | null | undefined,
  currentUserId: string | null | undefined,
): boolean {
  if (!item || !currentUserId) return false;
  return !item.is_system && item.user_id === currentUserId;
}

export type CustomTypeFormValidation =
  | { ok: true; name: string; countValue: number }
  | { ok: false; error: string };

export function validateCustomTypeForm(input: {
  name: string;
  countValue: string;
  countLabel: string;
}): CustomTypeFormValidation {
  const name = input.name.trim();
  if (!name) {
    return { ok: false, error: 'Name is required.' };
  }
  const countValue = parsePositiveInteger(input.countValue);
  if (countValue === null) {
    return {
      ok: false,
      error: `${input.countLabel} must be a whole number of at least 1.`,
    };
  }
  return { ok: true, name, countValue };
}

export function getVisibleItems<T extends { archived_at?: string | null }>(items: T[]): T[] {
  return items.filter((item) => !item.archived_at);
}

export function getArchivedCustomItems<T extends ManageableType>(
  items: T[],
  currentUserId: string | null | undefined,
): T[] {
  return items.filter((item) => canManageCustomType(item, currentUserId) && Boolean(item.archived_at));
}

export function pickNextAvailableItem<T extends { id: string; archived_at?: string | null }>(
  items: T[],
  excludedId: string,
): T | null {
  return items.find((item) => !item.archived_at && item.id !== excludedId) ?? null;
}

export function buildArchivePayload(now: Date = new Date()): { archived_at: string } {
  return { archived_at: now.toISOString() };
}

export function buildRestorePayload(): { archived_at: null } {
  return { archived_at: null };
}
