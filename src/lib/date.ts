/**
 * Local calendar date utilities.
 *
 * Always prefer these helpers over `new Date().toISOString().slice(0, 10)` for
 * PostgreSQL `DATE` columns (`prayer_date`, `completed_on`, `total_date`,
 * `record_date`, `read_date`, `log_date`), which represent local calendar days
 * rather than UTC instants.
 */

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Formats a Date as `YYYY-MM-DD` in the provided IANA timezone, falling back
 * to the device's local timezone if no valid timezone is given.
 */
export function toLocalDateStr(date: Date = new Date(), timeZone?: string | null): string {
  if (timeZone && timeZone.trim()) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: timeZone.trim(),
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(date);

      const year = parts.find((p) => p.type === 'year')?.value;
      const month = parts.find((p) => p.type === 'month')?.value;
      const day = parts.find((p) => p.type === 'day')?.value;
      if (year && month && day) {
        return `${year}-${month}-${day}`;
      }
    } catch {
      // Invalid IANA timezone string — fall back to device local timezone.
    }
  }

  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Parses a `YYYY-MM-DD` string as a local-midnight Date without UTC drift.
 */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Shifts a `YYYY-MM-DD` calendar date by `deltaDays` (positive or negative).
 */
export function shiftLocalDate(dateStr: string, deltaDays: number): string {
  const dt = parseLocalDate(dateStr);
  dt.setDate(dt.getDate() + deltaDays);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

/**
 * Returns exact `{ start, end }` `YYYY-MM-DD` bounds for a 0-based `monthIndex`
 * (0 = January, 1 = February, ..., 11 = December), safe for PostgreSQL `DATE`.
 */
export function monthDateRange(year: number, monthIndex: number): { start: string; end: string } {
  const normalized = new Date(year, monthIndex, 1);
  const y = normalized.getFullYear();
  const m = normalized.getMonth();
  const lastDay = new Date(y, m + 1, 0).getDate();
  const monthStr = `${y}-${pad2(m + 1)}`;
  return {
    start: `${monthStr}-01`,
    end: `${monthStr}-${pad2(lastDay)}`,
  };
}
