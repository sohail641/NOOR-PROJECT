import { describe, expect, it } from 'vitest';
import {
  applyFavouriteToggle,
  buildFavouritesSet,
  filterUserFavourites,
} from './durood';

describe('Durood per-user favourites', () => {
  it('supports favouriting a shared system Durood without mutating the system record', () => {
    const systemDurood = Object.freeze({
      id: 'sys-durood-1',
      user_id: null,
      name: 'Durood Ibrahim',
      is_system: true,
    });

    const initial = buildFavouritesSet([]);
    const { next, action } = applyFavouriteToggle(initial, systemDurood.id);

    expect(action).toBe('insert');
    expect(next.has(systemDurood.id)).toBe(true);
  });

  it('supports favouriting and unfavouriting a custom Durood', () => {
    const customId = 'custom-durood-1';
    const step1 = applyFavouriteToggle(new Set(), customId);
    expect(step1.action).toBe('insert');
    expect(step1.next.has(customId)).toBe(true);

    const step2 = applyFavouriteToggle(step1.next, customId);
    expect(step2.action).toBe('delete');
    expect(step2.next.has(customId)).toBe(false);
  });

  it('prevents duplicate favourites when building from rows', () => {
    const favs = buildFavouritesSet([
      { durood_type_id: 'd1' },
      { durood_type_id: 'd1' },
      { durood_type_id: 'd2' },
    ]);
    expect(favs.size).toBe(2);
    expect(favs.has('d1')).toBe(true);
    expect(favs.has('d2')).toBe(true);
  });

  it('isolates favourites per user', () => {
    const rows = [
      { user_id: 'user-a', durood_type_id: 'sys-1' },
      { user_id: 'user-b', durood_type_id: 'sys-2' },
    ];
    const userAFavs = filterUserFavourites(rows, 'user-a');
    const userBFavs = filterUserFavourites(rows, 'user-b');

    expect(userAFavs.has('sys-1')).toBe(true);
    expect(userAFavs.has('sys-2')).toBe(false);
    expect(userBFavs.has('sys-2')).toBe(true);
    expect(userBFavs.has('sys-1')).toBe(false);
  });
});
