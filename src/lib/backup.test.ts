import { describe, expect, it } from 'vitest';
import {
  BACKUP_FORMAT_VERSION,
  BACKUP_TABLES,
  DEFAULT_BACKUP_ORDER,
  buildBackupPayload,
  type FetchTablePage,
  type TableOrderBy,
} from './backup';

describe('buildBackupPayload', () => {
  it('paginates tables larger than pageSize with stable ordering without truncating rows', async () => {
    const totalRows = 2505;
    const allRows = Array.from({ length: totalRows }, (_, i) => ({ id: i + 1 }));
    const calls: Array<{ from: number; to: number; orderBy: TableOrderBy }> = [];

    const fetchPage: FetchTablePage = async (_table, from, to, orderBy) => {
      calls.push({ from, to, orderBy });
      return { data: allRows.slice(from, to + 1), error: null };
    };

    const result = await buildBackupPayload(fetchPage, {
      tables: ['qaza_completions'],
      pageSize: 1000,
      exportedAt: '2026-12-10T00:00:00.000Z',
    });

    expect(calls).toEqual([
      { from: 0, to: 999, orderBy: DEFAULT_BACKUP_ORDER },
      { from: 1000, to: 1999, orderBy: DEFAULT_BACKUP_ORDER },
      { from: 2000, to: 2999, orderBy: DEFAULT_BACKUP_ORDER },
    ]);
    expect(result.tables.qaza_completions).toHaveLength(2505);
    expect(result.metadata.row_counts.qaza_completions).toBe(2505);
    expect(result.metadata.skipped_tables).toEqual([]);
  });

  it('skips missing/errored tables without crashing and records error details', async () => {
    const fetchPage: FetchTablePage = async (table) => {
      if (table === 'user_durood_favourites') {
        return {
          data: null,
          error: { message: 'Could not find the table public.user_durood_favourites' },
        };
      }
      return { data: [{ id: 'row-1' }], error: null };
    };

    const result = await buildBackupPayload(fetchPage, {
      tables: ['habits', 'user_durood_favourites'],
      exportedAt: '2026-12-10T00:00:00.000Z',
    });

    expect(result.tables.habits).toHaveLength(1);
    expect(result.tables.user_durood_favourites).toBeUndefined();
    expect(result.metadata.row_counts.habits).toBe(1);
    expect(result.metadata.row_counts.user_durood_favourites).toBe(0);
    expect(result.metadata.skipped_tables).toEqual(['user_durood_favourites']);
    expect(result.metadata.errors.user_durood_favourites).toContain('user_durood_favourites');
  });

  it('includes required metadata and covers all expected user tables by default', async () => {
    const fetchPage: FetchTablePage = async () => ({ data: [], error: null });
    const result = await buildBackupPayload(fetchPage, {
      exportedAt: '2026-12-10T12:00:00.000Z',
    });

    expect(result.metadata.app_name).toBe('NOOR');
    expect(result.metadata.export_format_version).toBe(BACKUP_FORMAT_VERSION);
    expect(result.metadata.exported_at).toBe('2026-12-10T12:00:00.000Z');
    expect(Object.keys(result.tables)).toEqual([...BACKUP_TABLES]);
    expect(BACKUP_TABLES).toContain('prayer_settings');
    expect(BACKUP_TABLES).toContain('qaza_estimates');
    expect(BACKUP_TABLES).toContain('qaza_adjustments');
    expect(BACKUP_TABLES).toContain('durood_types');
    expect(BACKUP_TABLES).toContain('user_durood_favourites');
    expect(BACKUP_TABLES).toContain('user_favourites');
  });
});
