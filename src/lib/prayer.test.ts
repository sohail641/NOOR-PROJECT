import { describe, expect, it } from 'vitest';
import {
  computePrayerTimes,
  computeTahajjudWindow,
  getCalculationParameters,
} from './prayer';
import { resolveEffectiveSettings } from './usePrayerSettings';

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

describe('Prayer calculation engine (adhan)', () => {
  const testDate = new Date('2026-06-21T12:00:00Z');

  it('produces strictly ordered prayer times for Kolkata (Karachi)', () => {
    const times = computePrayerTimes(testDate, 22.5726, 88.3639, {
      calculationMethod: 1,
      asrMadhab: 'standard',
      timeZone: 'Asia/Kolkata',
    });

    const f = toMinutes(times.fajr);
    const s = toMinutes(times.sunrise);
    const d = toMinutes(times.dhuhr);
    const a = toMinutes(times.asr);
    const m = toMinutes(times.maghrib);
    const i = toMinutes(times.isha);

    expect(f).toBeLessThan(s);
    expect(s).toBeLessThan(d);
    expect(d).toBeLessThan(a);
    expect(a).toBeLessThan(m);
    expect(m).toBeLessThan(i);

    // Sanity check for Kolkata in June (IST): Fajr ~03:25-03:45, Sunrise ~04:50-05:00, Maghrib ~18:20-18:35
    expect(f).toBeGreaterThanOrEqual(3 * 60 + 15);
    expect(f).toBeLessThanOrEqual(4 * 60 + 15);
    expect(s).toBeGreaterThanOrEqual(4 * 60 + 40);
    expect(s).toBeLessThanOrEqual(5 * 60 + 15);
    expect(m).toBeGreaterThanOrEqual(18 * 60 + 10);
    expect(m).toBeLessThanOrEqual(18 * 60 + 45);
  });

  it('computes Hanafi Asr strictly later than Standard Asr', () => {
    const standard = computePrayerTimes(testDate, 22.5726, 88.3639, {
      calculationMethod: 1,
      asrMadhab: 'standard',
      timeZone: 'Asia/Kolkata',
    });
    const hanafi = computePrayerTimes(testDate, 22.5726, 88.3639, {
      calculationMethod: 1,
      asrMadhab: 'hanafi',
      timeZone: 'Asia/Kolkata',
    });

    expect(toMinutes(hanafi.asr)).toBeGreaterThan(toMinutes(standard.asr) + 30);
    expect(hanafi.fajr).toBe(standard.fajr);
    expect(hanafi.maghrib).toBe(standard.maghrib);
  });

  it('maps all supported calculation methods (1, 2, 3, 4, 5, 14) to distinct parameters', () => {
    const m1 = getCalculationParameters(1);
    const m2 = getCalculationParameters(2);
    const m3 = getCalculationParameters(3);
    const m4 = getCalculationParameters(4);
    const m5 = getCalculationParameters(5);
    const m14 = getCalculationParameters(14);

    expect(m1.fajrAngle).toBe(18);
    expect(m1.ishaAngle).toBe(18);
    expect(m2.fajrAngle).toBe(19.5);
    expect(m3.fajrAngle).toBe(18);
    expect(m3.ishaAngle).toBe(17);
    expect(m4.ishaInterval).toBe(90); // Umm al-Qura
    expect(m5.fajrAngle).toBe(15); // ISNA
    expect(m14.fajrAngle).toBe(20); // Singapore
  });

  it('uses saved prayer_settings and falls back safely when missing', () => {
    const defaults = resolveEffectiveSettings(null);
    expect(defaults.latitude).toBeCloseTo(29.9587);
    expect(defaults.longitude).toBeCloseTo(31.5619);
    expect(defaults.calculation_method).toBe(3);
    expect(defaults.asr_madhab).toBe('standard');
    expect(defaults.timezone.length).toBeGreaterThan(0);

    const custom = resolveEffectiveSettings({
      latitude: 22.5726,
      longitude: 88.3639,
      calculation_method: 1,
      asr_madhab: 'hanafi',
      timezone: 'Asia/Kolkata',
    });
    expect(custom.latitude).toBe(22.5726);
    expect(custom.asr_madhab).toBe('hanafi');
    expect(custom.timezone).toBe('Asia/Kolkata');
  });

  it('calculates Tahajjud last third between Maghrib and next Fajr', () => {
    const evening = new Date('2026-12-09T20:00:00+05:30');
    const win = computeTahajjudWindow(evening, 22.5726, 88.3639, {
      calculationMethod: 1,
      asrMadhab: 'hanafi',
      timeZone: 'Asia/Kolkata',
    });

    // Night length in Dec Kolkata: Maghrib ~16:52, Fajr ~04:50 -> ~12h -> last third ~00:50
    expect(win.nightStart).toBeGreaterThan(16 * 60);
    expect(win.fajrEnd).toBeLessThan(6 * 60);
    expect(win.lastThirdStart).toBeLessThan(win.fajrEnd);
    expect(win.lastThirdStart).toBeGreaterThan(0);
  });

  it('handles after-midnight before-Fajr by using yesterday Maghrib to today Fajr', () => {
    // 01:30 AM IST on Dec 10 -> still in the night of Dec 9 -> Dec 10
    const afterMidnight = new Date('2026-12-10T01:30:00+05:30');
    const win = computeTahajjudWindow(afterMidnight, 22.5726, 88.3639, {
      calculationMethod: 1,
      asrMadhab: 'hanafi',
      timeZone: 'Asia/Kolkata',
    });

    const todayDec10 = computePrayerTimes(afterMidnight, 22.5726, 88.3639, {
      calculationMethod: 1,
      asrMadhab: 'hanafi',
      timeZone: 'Asia/Kolkata',
    });

    expect(win.fajrTime).toBe(todayDec10.fajr);
  });
});
