import { describe, expect, it } from 'vitest';
import {
  buildSessionTimestamps,
  formatLocationSummary,
  isValidCoordinates,
  parsePositiveInteger,
  validateCoordinates,
} from './validation';

describe('validateCoordinates', () => {
  it('accepts valid decimal coordinates including boundaries', () => {
    expect(validateCoordinates('28.6692', '77.4538')).toEqual({
      ok: true,
      latitude: 28.6692,
      longitude: 77.4538,
    });
    expect(validateCoordinates('-90', '-180')).toEqual({
      ok: true,
      latitude: -90,
      longitude: -180,
    });
    expect(validateCoordinates('90', '180')).toEqual({
      ok: true,
      latitude: 90,
      longitude: 180,
    });
    expect(validateCoordinates('0', '0')).toEqual({
      ok: true,
      latitude: 0,
      longitude: 0,
    });
  });

  it('rejects empty inputs', () => {
    expect(validateCoordinates('', '77.4538').ok).toBe(false);
    expect(validateCoordinates('28.6692', '').ok).toBe(false);
  });

  it('rejects commas, degree symbols, spaces, and non-numeric strings', () => {
    expect(validateCoordinates('28,6692', '77.4538').ok).toBe(false);
    expect(validateCoordinates('28.6692°', '77.4538').ok).toBe(false);
    expect(validateCoordinates(' 28.6692', '77.4538').ok).toBe(false);
    expect(validateCoordinates('28.6692', '77.4538 ').ok).toBe(false);
    expect(validateCoordinates('abc', '77.4538').ok).toBe(false);
  });

  it('rejects out-of-range coordinates', () => {
    expect(validateCoordinates('90.0001', '77.4538')).toEqual({
      ok: false,
      error: 'Latitude must be between -90 and 90.',
    });
    expect(validateCoordinates('-91', '77.4538').ok).toBe(false);
    expect(validateCoordinates('28.6692', '180.0001')).toEqual({
      ok: false,
      error: 'Longitude must be between -180 and 180.',
    });
    expect(validateCoordinates('28.6692', '-181').ok).toBe(false);
  });
});

describe('isValidCoordinates', () => {
  it('validates numeric coordinate ranges', () => {
    expect(isValidCoordinates(28.6692, 77.4538)).toBe(true);
    expect(isValidCoordinates(91, 0)).toBe(false);
    expect(isValidCoordinates(0, -181)).toBe(false);
    expect(isValidCoordinates(NaN, 0)).toBe(false);
    expect(isValidCoordinates(null, 0)).toBe(false);
  });
});

describe('buildSessionTimestamps', () => {
  it('preserves earlier started_at and guarantees finished_at >= started_at', () => {
    const started = '2026-12-11T10:00:00.000Z';
    const now = new Date('2026-12-11T10:05:00.000Z');
    const ts = buildSessionTimestamps(started, now);
    expect(ts.started_at).toBe(started);
    expect(ts.finished_at).toBe('2026-12-11T10:05:00.000Z');
    expect(Date.parse(ts.finished_at)).toBeGreaterThanOrEqual(Date.parse(ts.started_at));
  });

  it('uses finished_at when started_at is missing or invalid', () => {
    const now = new Date('2026-12-11T10:05:00.000Z');
    expect(buildSessionTimestamps(null, now)).toEqual({
      started_at: '2026-12-11T10:05:00.000Z',
      finished_at: '2026-12-11T10:05:00.000Z',
    });
    expect(buildSessionTimestamps('not-a-date', now)).toEqual({
      started_at: '2026-12-11T10:05:00.000Z',
      finished_at: '2026-12-11T10:05:00.000Z',
    });
  });

  it('clamps started_at if it is after finished_at', () => {
    const futureStart = '2026-12-11T10:10:00.000Z';
    const now = new Date('2026-12-11T10:05:00.000Z');
    const ts = buildSessionTimestamps(futureStart, now);
    expect(ts.started_at).toBe(ts.finished_at);
  });
});

describe('parsePositiveInteger', () => {
  it('accepts valid positive integers', () => {
    expect(parsePositiveInteger('1')).toBe(1);
    expect(parsePositiveInteger('33')).toBe(33);
    expect(parsePositiveInteger(' 100 ')).toBe(100);
  });

  it('rejects zero, negative, decimal, empty, and non-numeric inputs', () => {
    expect(parsePositiveInteger('0')).toBeNull();
    expect(parsePositiveInteger('-5')).toBeNull();
    expect(parsePositiveInteger('3.14')).toBeNull();
    expect(parsePositiveInteger('')).toBeNull();
    expect(parsePositiveInteger('   ')).toBeNull();
    expect(parsePositiveInteger('abc')).toBeNull();
    expect(parsePositiveInteger('12a')).toBeNull();
  });
});

describe('formatLocationSummary', () => {
  it('formats coordinates and timezone into a readable label', () => {
    expect(formatLocationSummary(28.6692, 77.4538, 'Asia/Calcutta')).toBe(
      'Prayer times for 28.6692, 77.4538 (Asia/Calcutta)',
    );
  });
});
