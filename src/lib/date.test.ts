import { describe, expect, it } from 'vitest';
import { monthDateRange, parseLocalDate, toLocalDateStr } from './date';

describe('Local date utilities', () => {
  it('returns the Asia/Kolkata calendar date at 01:00 IST when UTC is still previous day', () => {
    // 2026-12-09 01:00:00 IST === 2026-12-08 19:30:00 UTC
    const instant = new Date('2026-12-09T01:00:00+05:30');
    expect(toLocalDateStr(instant, 'Asia/Kolkata')).toBe('2026-12-09');
    expect(toLocalDateStr(instant, 'UTC')).toBe('2026-12-08');
  });

  it('handles February in leap and non-leap years, April, and December', () => {
    expect(monthDateRange(2024, 1)).toEqual({ start: '2024-02-01', end: '2024-02-29' });
    expect(monthDateRange(2026, 1)).toEqual({ start: '2026-02-01', end: '2026-02-28' });
    expect(monthDateRange(2026, 3)).toEqual({ start: '2026-04-01', end: '2026-04-30' });
    expect(monthDateRange(2026, 11)).toEqual({ start: '2026-12-01', end: '2026-12-31' });
  });

  it('parses YYYY-MM-DD as local calendar date without off-by-one shift', () => {
    const d = parseLocalDate('2026-02-15');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(1);
    expect(d.getDate()).toBe(15);
  });
});
