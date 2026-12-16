import { describe, expect, it } from 'vitest';
import {
  computePrayerTimes,
  computeTahajjudWindow,
  getCalculationParameters,
  getNightWindow,
  getPrayerState,
  type PrayerTimes,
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

describe('getPrayerState', () => {
  const yesterday: PrayerTimes = {
    fajr: '05:10',
    sunrise: '06:35',
    dhuhr: '12:10',
    asr: '15:15',
    maghrib: '17:20',
    isha: '18:40',
  };
  const today: PrayerTimes = {
    fajr: '05:12',
    sunrise: '06:36',
    dhuhr: '12:11',
    asr: '15:16',
    maghrib: '17:21',
    isha: '18:42',
  };
  const tomorrow: PrayerTimes = {
    fajr: '05:14',
    sunrise: '06:37',
    dhuhr: '12:12',
    asr: '15:17',
    maghrib: '17:22',
    isha: '18:43',
  };
  const tz = 'Asia/Kolkata';

  function at(hhmm: string): Date {
    return new Date(`2026-12-11T${hhmm}:00+05:30`);
  }

  it('2:00 AM is Isha started at yesterday Isha and ending at today Fajr', () => {
    const s = getPrayerState(at('02:00'), today, yesterday, tomorrow, { timeZone: tz });
    expect(s.phase).toBe('prayer');
    expect(s.current).toBe('isha');
    expect(s.currentStartedAt).toBe(yesterday.isha);
    expect(s.currentEndsAt).toBe(today.fajr);
    expect(s.next).toBe('fajr');
    expect(s.nextStartsAt).toBe(today.fajr);
    expect(s.remainingMinutes).toBe(3 * 60 + 12);
  });

  it('midnight (00:00) is Isha started at yesterday Isha', () => {
    const s = getPrayerState(at('00:00'), today, yesterday, tomorrow, { timeZone: tz });
    expect(s.phase).toBe('prayer');
    expect(s.current).toBe('isha');
    expect(s.currentStartedAt).toBe(yesterday.isha);
    expect(s.currentEndsAt).toBe(today.fajr);
    expect(s.next).toBe('fajr');
  });

  it('exactly at Fajr starts Fajr until sunrise', () => {
    const s = getPrayerState(at('05:12'), today, yesterday, tomorrow, { timeZone: tz });
    expect(s.phase).toBe('prayer');
    expect(s.current).toBe('fajr');
    expect(s.currentStartedAt).toBe(today.fajr);
    expect(s.currentEndsAt).toBe(today.sunrise);
    expect(s.next).toBe('dhuhr');
    expect(s.nextStartsAt).toBe(today.dhuhr);
  });

  it('between Fajr and sunrise is Fajr', () => {
    const s = getPrayerState(at('05:45'), today, yesterday, tomorrow, { timeZone: tz });
    expect(s.phase).toBe('prayer');
    expect(s.current).toBe('fajr');
    expect(s.currentEndsAt).toBe(today.sunrise);
    expect(s.remainingMinutes).toBe(51);
  });

  it('exactly at sunrise is phase none with next Dhuhr', () => {
    const s = getPrayerState(at('06:36'), today, yesterday, tomorrow, { timeZone: tz });
    expect(s.phase).toBe('none');
    expect(s.current).toBeNull();
    expect(s.currentStartedAt).toBeNull();
    expect(s.currentEndsAt).toBeNull();
    expect(s.next).toBe('dhuhr');
    expect(s.nextStartsAt).toBe(today.dhuhr);
  });

  it('mid-morning is phase none with next Dhuhr', () => {
    const s = getPrayerState(at('10:00'), today, yesterday, tomorrow, { timeZone: tz });
    expect(s.phase).toBe('none');
    expect(s.current).toBeNull();
    expect(s.next).toBe('dhuhr');
    expect(s.nextStartsAt).toBe(today.dhuhr);
    expect(s.remainingMinutes).toBe(2 * 60 + 11);
  });

  it('Dhuhr window runs from Dhuhr until Asr', () => {
    const s = getPrayerState(at('12:30'), today, yesterday, tomorrow, { timeZone: tz });
    expect(s.phase).toBe('prayer');
    expect(s.current).toBe('dhuhr');
    expect(s.currentStartedAt).toBe(today.dhuhr);
    expect(s.currentEndsAt).toBe(today.asr);
    expect(s.next).toBe('asr');
  });

  it('Asr window runs from Asr until Maghrib', () => {
    const s = getPrayerState(at('16:00'), today, yesterday, tomorrow, { timeZone: tz });
    expect(s.phase).toBe('prayer');
    expect(s.current).toBe('asr');
    expect(s.currentStartedAt).toBe(today.asr);
    expect(s.currentEndsAt).toBe(today.maghrib);
    expect(s.next).toBe('maghrib');
  });

  it('Maghrib window runs from Maghrib until Isha', () => {
    const s = getPrayerState(at('18:00'), today, yesterday, tomorrow, { timeZone: tz });
    expect(s.phase).toBe('prayer');
    expect(s.current).toBe('maghrib');
    expect(s.currentStartedAt).toBe(today.maghrib);
    expect(s.currentEndsAt).toBe(today.isha);
    expect(s.next).toBe('isha');
  });

  it('Isha window runs from Isha until tomorrow Fajr', () => {
    const s = getPrayerState(at('20:00'), today, yesterday, tomorrow, { timeZone: tz });
    expect(s.phase).toBe('prayer');
    expect(s.current).toBe('isha');
    expect(s.currentStartedAt).toBe(today.isha);
    expect(s.currentEndsAt).toBe(tomorrow.fajr);
    expect(s.next).toBe('fajr');
    expect(s.nextStartsAt).toBe(tomorrow.fajr);
  });

  it('23:59 is Isha started today and ending at tomorrow Fajr', () => {
    const s = getPrayerState(at('23:59'), today, yesterday, tomorrow, { timeZone: tz });
    expect(s.phase).toBe('prayer');
    expect(s.current).toBe('isha');
    expect(s.currentStartedAt).toBe(today.isha);
    expect(s.currentEndsAt).toBe(tomorrow.fajr);
    expect(s.remainingMinutes).toBe(5 * 60 + 15);
  });
});

describe('getNightWindow', () => {
  const yesterday: PrayerTimes = {
    fajr: '05:10',
    sunrise: '06:35',
    dhuhr: '12:10',
    asr: '15:15',
    maghrib: '17:20',
    isha: '18:40',
  };
  const today: PrayerTimes = {
    fajr: '05:12',
    sunrise: '06:36',
    dhuhr: '12:11',
    asr: '15:16',
    maghrib: '17:21',
    isha: '18:42',
  };
  const tomorrow: PrayerTimes = {
    fajr: '05:14',
    sunrise: '06:37',
    dhuhr: '12:12',
    asr: '15:17',
    maghrib: '17:22',
    isha: '18:43',
  };
  const tz = 'Asia/Kolkata';

  function at(hhmm: string): Date {
    return new Date(`2026-12-11T${hhmm}:00+05:30`);
  }

  function expectOrdered(w: ReturnType<typeof getNightWindow>) {
    expect(w.start).toBeLessThan(w.midnight);
    expect(w.midnight).toBeLessThan(w.lastThirdStart);
    expect(w.lastThirdStart).toBeLessThan(w.end);
    expect(w.progress).toBeGreaterThanOrEqual(0);
    expect(w.progress).toBeLessThanOrEqual(1);
  }

  it('8:00 PM uses tonight window (today Maghrib -> tomorrow Fajr)', () => {
    const w = getNightWindow(at('20:00'), yesterday, today, tomorrow, { timeZone: tz });
    expectOrdered(w);
    expect(w.startTime).toBe(today.maghrib);
    expect(w.endTime).toBe(tomorrow.fajr);
    expect(w.isInsideWindow).toBe(true);
    expect(w.progress).toBeGreaterThan(0);
    expect(w.progress).toBeLessThan(1);
  });

  it('at exactly Maghrib starts at progress 0 inside the window', () => {
    const w = getNightWindow(at('17:21'), yesterday, today, tomorrow, { timeZone: tz });
    expectOrdered(w);
    expect(w.startTime).toBe(today.maghrib);
    expect(w.endTime).toBe(tomorrow.fajr);
    expect(w.progress).toBe(0);
    expect(w.isInsideWindow).toBe(true);
  });

  it('at midnight (00:00) uses yesterday Maghrib -> today Fajr', () => {
    const w = getNightWindow(at('00:00'), yesterday, today, tomorrow, { timeZone: tz });
    expectOrdered(w);
    expect(w.startTime).toBe(yesterday.maghrib);
    expect(w.endTime).toBe(today.fajr);
    expect(w.isInsideWindow).toBe(true);
    expect(w.progress).toBeGreaterThan(0.5);
  });

  it('at 1:37 AM uses yesterday Maghrib -> today Fajr', () => {
    const w = getNightWindow(at('01:37'), yesterday, today, tomorrow, { timeZone: tz });
    expectOrdered(w);
    expect(w.startTime).toBe(yesterday.maghrib);
    expect(w.endTime).toBe(today.fajr);
    expect(w.isInsideWindow).toBe(true);
    expect(w.progress).toBeGreaterThan(0.5);
  });

  it('at 2:00 AM window starts at yesterday Maghrib', () => {
    const w = getNightWindow(at('02:00'), yesterday, today, tomorrow, { timeZone: tz });
    expectOrdered(w);
    expect(w.startTime).toBe(yesterday.maghrib);
    expect(w.endTime).toBe(today.fajr);
    expect(w.isInsideWindow).toBe(true);
  });

  it('at exactly Fajr switches to tonight window with progress 0', () => {
    const w = getNightWindow(at('05:12'), yesterday, today, tomorrow, { timeZone: tz });
    expectOrdered(w);
    expect(w.startTime).toBe(today.maghrib);
    expect(w.endTime).toBe(tomorrow.fajr);
    expect(w.progress).toBe(0);
    expect(w.isInsideWindow).toBe(false);
  });

  it('mid-day after Fajr uses tonight window with progress 0', () => {
    const w = getNightWindow(at('13:00'), yesterday, today, tomorrow, { timeZone: tz });
    expectOrdered(w);
    expect(w.startTime).toBe(today.maghrib);
    expect(w.endTime).toBe(tomorrow.fajr);
    expect(w.progress).toBe(0);
    expect(w.isInsideWindow).toBe(false);
  });
});
