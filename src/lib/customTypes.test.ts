import { describe, expect, it } from 'vitest';
import {
  buildArchivePayload,
  buildRestorePayload,
  canManageCustomType,
  getArchivedCustomItems,
  getVisibleItems,
  pickNextAvailableItem,
  validateCustomTypeForm,
} from './customTypes';

function makeItem(overrides: Partial<{
  id: string;
  user_id: string | null;
  is_system: boolean;
  archived_at: string | null;
}> = {}) {
  return {
    id: 'item-1',
    user_id: 'user-1',
    is_system: false,
    archived_at: null,
    ...overrides,
  };
}

describe('canManageCustomType', () => {
  it('returns true only for non-system items owned by the current user', () => {
    expect(canManageCustomType(makeItem(), 'user-1')).toBe(true);
    expect(canManageCustomType(makeItem({ is_system: true, user_id: null }), 'user-1')).toBe(false);
    expect(canManageCustomType(makeItem({ user_id: 'user-2' }), 'user-1')).toBe(false);
    expect(canManageCustomType(makeItem(), null)).toBe(false);
    expect(canManageCustomType(null, 'user-1')).toBe(false);
  });
});

describe('validateCustomTypeForm', () => {
  it('trims name and validates integer target/goal >= 1', () => {
    expect(
      validateCustomTypeForm({ name: '  Ya Latif  ', countValue: '100', countLabel: 'Daily goal' }),
    ).toEqual({
      ok: true,
      name: 'Ya Latif',
      countValue: 100,
    });
  });

  it('rejects empty names and invalid numbers', () => {
    expect(
      validateCustomTypeForm({ name: '   ', countValue: '33', countLabel: 'Default target' }),
    ).toEqual({
      ok: false,
      error: 'Name is required.',
    });
    expect(
      validateCustomTypeForm({ name: 'Zikr', countValue: '0', countLabel: 'Default target' }),
    ).toEqual({
      ok: false,
      error: 'Default target must be a whole number of at least 1.',
    });
    expect(
      validateCustomTypeForm({ name: 'Durood', countValue: '-1', countLabel: 'Daily goal' }).ok,
    ).toBe(false);
    expect(
      validateCustomTypeForm({ name: 'Durood', countValue: '2.5', countLabel: 'Daily goal' }).ok,
    ).toBe(false);
    expect(
      validateCustomTypeForm({ name: 'Durood', countValue: 'abc', countLabel: 'Daily goal' }).ok,
    ).toBe(false);
  });
});

describe('getVisibleItems, getArchivedCustomItems, and pickNextAvailableItem', () => {
  it('separates active vs archived custom items and picks next available', () => {
    const sys = makeItem({ id: 'sys', is_system: true, user_id: null });
    const activeCustom = makeItem({ id: 'c1' });
    const archivedCustom = makeItem({ id: 'c2', archived_at: '2026-12-16T00:00:00Z' });
    const archivedOtherUser = makeItem({
      id: 'c3',
      user_id: 'user-2',
      archived_at: '2026-12-16T00:00:00Z',
    });

    const all = [sys, activeCustom, archivedCustom, archivedOtherUser];
    expect(getVisibleItems(all).map((i) => i.id)).toEqual(['sys', 'c1']);
    expect(getArchivedCustomItems(all, 'user-1').map((i) => i.id)).toEqual(['c2']);
    expect(pickNextAvailableItem(all, 'c1')?.id).toBe('sys');
    expect(pickNextAvailableItem([archivedCustom], 'c2')).toBeNull();
  });
});

describe('buildArchivePayload and buildRestorePayload', () => {
  it('builds ISO archived_at for archive and null for restore', () => {
    const now = new Date('2026-12-16T19:35:00.000Z');
    expect(buildArchivePayload(now)).toEqual({ archived_at: '2026-12-16T19:35:00.000Z' });
    expect(buildRestorePayload()).toEqual({ archived_at: null });
  });
});
