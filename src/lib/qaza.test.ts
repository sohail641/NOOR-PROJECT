import { describe, expect, it } from 'vitest';
import {
  estimateQaza,
  generateIdempotencyKey,
  outstandingPerPrayer,
  sumQazaAdjustments,
  sumQazaCompletions,
} from './qaza';
import type { ObligatoryPrayer } from './prayer';

describe('Qaza engine & Option C data integrity', () => {
  it('aggregates multiple batches on the same prayer and date using SUM(count)', () => {
    const completions: Array<{ id: string; prayer: ObligatoryPrayer; completed_on: string; count?: number }> = [
      { id: '1', prayer: 'fajr', completed_on: '2026-12-09', count: 5 },
      { id: '2', prayer: 'fajr', completed_on: '2026-12-09', count: 3 },
      { id: '3', prayer: 'asr', completed_on: '2026-12-09' }, // legacy row without count defaults to 1
    ];

    const totals = sumQazaCompletions(completions);
    expect(totals.get('fajr')).toBe(8);
    expect(totals.get('asr')).toBe(1);
    expect(totals.get('dhuhr')).toBeUndefined();
  });

  it('reduces total only by the undone event when undoing one selected batch', () => {
    const completions = [
      { id: 'evt-1', prayer: 'dhuhr' as const, completed_on: '2026-12-09', count: 4 },
      { id: 'evt-2', prayer: 'dhuhr' as const, completed_on: '2026-12-09', count: 2 },
    ];

    const afterUndo = completions.filter((c) => c.id !== 'evt-1');
    const totals = sumQazaCompletions(afterUndo);
    expect(totals.get('dhuhr')).toBe(2);
  });

  it('excludes Ramadan days when ramadanExcluded is true', () => {
    const baseInput = {
      startDate: '2026-02-01',
      endDate: '2026-04-30',
      perPrayer: {
        fajr: { weeklyFrequency: 7 },
        dhuhr: { weeklyFrequency: 0 },
        asr: { weeklyFrequency: 0 },
        maghrib: { weeklyFrequency: 0 },
        isha: { weeklyFrequency: 0 },
      },
    };

    const withRamadan = estimateQaza({ ...baseInput, ramadanExcluded: false });
    const withoutRamadan = estimateQaza({ ...baseInput, ramadanExcluded: true });

    const fajrWith = withRamadan.perPrayer.find((p) => p.prayer === 'fajr')!.missedEstimate;
    const fajrWithout = withoutRamadan.perPrayer.find((p) => p.prayer === 'fajr')!.missedEstimate;

    expect(fajrWith).toBe(89); // Feb (28) + Mar (31) + Apr (30) = 89 days
    expect(fajrWithout).toBeLessThan(fajrWith);
    expect(fajrWith - fajrWithout).toBeGreaterThanOrEqual(28);
    expect(fajrWith - fajrWithout).toBeLessThanOrEqual(31);
  });

  it('applies positive and negative manual adjustments and clamps remaining at 0', () => {
    const estimates = new Map<ObligatoryPrayer, number>([
      ['fajr', 100],
      ['dhuhr', 20],
      ['asr', 10],
    ]);
    const completions = sumQazaCompletions([
      { prayer: 'fajr', count: 30 },
      { prayer: 'asr', count: 15 },
    ]);
    const adjustments = sumQazaAdjustments([
      { prayer: 'fajr', delta: 15 },
      { prayer: 'fajr', delta: -5 },
      { prayer: 'dhuhr', delta: -25 },
    ]);

    const summary = outstandingPerPrayer(estimates, completions, adjustments);
    const fajr = summary.find((s) => s.prayer === 'fajr')!;
    const dhuhr = summary.find((s) => s.prayer === 'dhuhr')!;
    const asr = summary.find((s) => s.prayer === 'asr')!;

    expect(fajr.adjusted).toBe(10);
    expect(fajr.remaining).toBe(80); // 100 + 10 - 30
    expect(dhuhr.remaining).toBe(0); // 20 - 25 clamped to 0
    expect(asr.remaining).toBe(0); // 10 - 15 clamped to 0
  });

  it('generates distinct valid UUIDv4 idempotency keys', () => {
    const k1 = generateIdempotencyKey();
    const k2 = generateIdempotencyKey();
    const uuidV4Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    expect(k1).toMatch(uuidV4Regex);
    expect(k2).toMatch(uuidV4Regex);
    expect(k1).not.toBe(k2);
  });
});
