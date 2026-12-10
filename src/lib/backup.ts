export const BACKUP_FORMAT_VERSION = '1.0';
export const BACKUP_PAGE_SIZE = 1000;

export const BACKUP_TABLES = [
  'prayer_settings',
  'prayer_occurrences',
  'qaza_estimates',
  'qaza_completions',
  'qaza_adjustments',
  'tasbeeh_types',
  'tasbeeh_sessions',
  'tasbeeh_daily_totals',
  'durood_types',
  'durood_sessions',
  'durood_daily_totals',
  'user_durood_favourites',
  'tahajjud_records',
  'tahajjud_reminders',
  'surah_reminders',
  'surah_reading_history',
  'habits',
  'habit_logs',
  'user_favourites',
] as const;

export type BackupTableName = (typeof BACKUP_TABLES)[number];

export interface TablePageResult {
  data: unknown[] | null;
  error: { message: string } | null;
}

export interface TableOrderBy {
  column: string;
  ascending: boolean;
}

export const DEFAULT_BACKUP_ORDER: TableOrderBy = {
  column: 'id',
  ascending: true,
};

export type FetchTablePage = (
  table: string,
  from: number,
  to: number,
  orderBy: TableOrderBy,
) => Promise<TablePageResult>;

export interface NoorBackupPayload {
  metadata: {
    app_name: 'NOOR';
    export_format_version: string;
    exported_at: string;
    row_counts: Record<string, number>;
    skipped_tables: string[];
    errors: Record<string, string>;
  };
  tables: Record<string, unknown[]>;
}

/**
 * Fetches all rows from every configured table using `.range()` pagination
 * (never silently truncating at 1000 rows), skipping any table that errors
 * (e.g. not yet migrated) and recording its error in metadata.
 */
export async function buildBackupPayload(
  fetchPage: FetchTablePage,
  options?: {
    tables?: readonly string[];
    pageSize?: number;
    exportedAt?: string;
  },
): Promise<NoorBackupPayload> {
  const tablesList = options?.tables ?? BACKUP_TABLES;
  const pageSize = options?.pageSize ?? BACKUP_PAGE_SIZE;
  const exportedAt = options?.exportedAt ?? new Date().toISOString();

  const rowCounts: Record<string, number> = {};
  const skippedTables: string[] = [];
  const errors: Record<string, string> = {};
  const tables: Record<string, unknown[]> = {};

  for (const table of tablesList) {
    const rows: unknown[] = [];
    let from = 0;
    let tableError: string | null = null;

    while (true) {
      const to = from + pageSize - 1;
      try {
        const res = await fetchPage(table, from, to, DEFAULT_BACKUP_ORDER);
        if (res.error) {
          tableError = res.error.message || 'Unknown database error';
          break;
        }
        const batch = res.data ?? [];
        rows.push(...batch);
        if (batch.length < pageSize) {
          break;
        }
        from += pageSize;
      } catch (err) {
        tableError = err instanceof Error ? err.message : String(err);
        break;
      }
    }

    if (tableError) {
      skippedTables.push(table);
      errors[table] = tableError;
      rowCounts[table] = 0;
    } else {
      tables[table] = rows;
      rowCounts[table] = rows.length;
    }
  }

  return {
    metadata: {
      app_name: 'NOOR',
      export_format_version: BACKUP_FORMAT_VERSION,
      exported_at: exportedAt,
      row_counts: rowCounts,
      skipped_tables: skippedTables,
      errors,
    },
    tables,
  };
}
