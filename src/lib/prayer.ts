import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  Madhab,
  PrayerTimes as AdhanPrayerTimes,
  SunnahTimes,
} from 'adhan';
import { parseLocalDate, shiftLocalDate, toLocalDateStr } from './date';

export const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type PrayerKey = (typeof PRAYERS)[number];
export type ObligatoryPrayer = Exclude<PrayerKey, 'sunrise'>;

export const OBLIGATORY_PRAYERS: ObligatoryPrayer[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export interface PrayerTimes {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

export type AsrMadhab = 'standard' | 'hanafi';

export interface PrayerCalculationOptions {
  calculationMethod?: number;
  asrMadhab?: AsrMadhab;
  timeZone?: string | null;
}

export const DEFAULT_PRAYER_COORDS = {
  latitude: 29.9587,
  longitude: 31.5619,
  calculation_method: 3,
  asr_madhab: 'standard' as AsrMadhab,
};

/** Resolves the device's IANA timezone, falling back to 'UTC'. */
export function getDeviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** Maps numeric `prayer_settings.calculation_method` IDs to `adhan` parameters. */
export function getCalculationParameters(
  methodId: number = 3,
  asrMadhab: AsrMadhab = 'standard',
): CalculationParameters {
  let params: CalculationParameters;
  switch (methodId) {
    case 1:
      params = CalculationMethod.Karachi();
      break;
    case 2:
      params = CalculationMethod.Egyptian();
      break;
    case 4:
      params = CalculationMethod.UmmAlQura();
      break;
    case 5:
      params = CalculationMethod.NorthAmerica();
      break;
    case 14:
      params = CalculationMethod.Singapore();
      break;
    case 3:
    default:
      params = CalculationMethod.MuslimWorldLeague();
      break;
  }

  params.madhab = asrMadhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

function formatDateToHHMM(
  dt: Date,
  timeZone?: string | null,
  explicitOffsetMinutes?: number,
): string {
  if (timeZone && timeZone.trim()) {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: timeZone.trim(),
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).formatToParts(dt);
      const h = parts.find((p) => p.type === 'hour')?.value;
      const m = parts.find((p) => p.type === 'minute')?.value;
      if (h && m) return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`;
    } catch {
      // Fall back below if timezone string is invalid.
    }
  }

  if (typeof explicitOffsetMinutes === 'number') {
    const shifted = new Date(dt.getTime() + explicitOffsetMinutes * 60000);
    return `${String(shifted.getUTCHours()).padStart(2, '0')}:${String(shifted.getUTCMinutes()).padStart(2, '0')}`;
  }

  return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
}

function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function dateInZone(date: Date, timeZone?: string | null): Date {
  const localStr = toLocalDateStr(date, timeZone);
  return parseLocalDate(localStr);
}

/**
 * Computes daily prayer times using the `adhan` astronomical library.
 * Returns times as `HH:MM` 24-hour strings in `options.timeZone` (or device timezone).
 */
export function computePrayerTimes(
  date: Date,
  latitude: number,
  longitude: number,
  optionsOrTzOffset?: number | PrayerCalculationOptions,
): PrayerTimes {
  const opts: PrayerCalculationOptions =
    typeof optionsOrTzOffset === 'number' ? {} : (optionsOrTzOffset ?? {});
  const explicitOffset = typeof optionsOrTzOffset === 'number' ? optionsOrTzOffset : undefined;
  const tz = opts.timeZone ?? (explicitOffset === undefined ? getDeviceTimeZone() : null);

  const coords = new Coordinates(latitude, longitude);
  const params = getCalculationParameters(opts.calculationMethod ?? 3, opts.asrMadhab ?? 'standard');
  const targetDate = tz ? dateInZone(date, tz) : new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const adhanTimes = new AdhanPrayerTimes(coords, targetDate, params);

  return {
    fajr: formatDateToHHMM(adhanTimes.fajr, tz, explicitOffset),
    sunrise: formatDateToHHMM(adhanTimes.sunrise, tz, explicitOffset),
    dhuhr: formatDateToHHMM(adhanTimes.dhuhr, tz, explicitOffset),
    asr: formatDateToHHMM(adhanTimes.asr, tz, explicitOffset),
    maghrib: formatDateToHHMM(adhanTimes.maghrib, tz, explicitOffset),
    isha: formatDateToHHMM(adhanTimes.isha, tz, explicitOffset),
  };
}

export function formatPrayerTime(hhmm: string): string {
  const [hStr, m] = hhmm.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${suffix}`;
}

/** Returns the current clock minutes since midnight in the given timezone (or device local). */
export function currentMinutesInZone(now: Date, timeZone?: string | null): number {
  const hhmm = formatDateToHHMM(now, timeZone ?? getDeviceTimeZone());
  return hhmmToMinutes(hhmm);
}

/** Returns the next prayer key + time given current local time (or timezone). */
export function nextPrayer(
  times: PrayerTimes,
  now: Date,
  timeZone?: string | null,
): { key: PrayerKey; time: string; remainingMinutes: number } {
  const nowMinutes = timeZone
    ? currentMinutesInZone(now, timeZone)
    : now.getHours() * 60 + now.getMinutes();

  for (const key of PRAYERS) {
    const t = hhmmToMinutes(times[key]);
    if (t > nowMinutes) {
      return { key, time: times[key], remainingMinutes: t - nowMinutes };
    }
  }
  // After Isha -> tomorrow's Fajr
  const fajrTomorrow = hhmmToMinutes(times.fajr) + 24 * 60;
  return { key: 'fajr', time: times.fajr, remainingMinutes: fajrTomorrow - nowMinutes };
}

/** Supported Isha window end-time rules. Only `'fajr'` is currently implemented. */
export type IshaEndRule = 'fajr' | 'midnight';
export const DEFAULT_ISHA_END_RULE: IshaEndRule = 'fajr';

export interface PrayerState {
  phase: 'prayer' | 'none';
  current: ObligatoryPrayer | null;
  currentStartedAt: string | null;
  currentEndsAt: string | null;
  next: ObligatoryPrayer;
  nextStartsAt: string;
  remainingMinutes: number;
}

export interface PrayerStateOptions {
  /** IANA timezone used to interpret `now` consistently across devices. */
  timeZone?: string | null;
  /** Rule for when the Isha window ends (default `'fajr'`; `'midnight'` is unimplemented). */
  ishaEndRule?: IshaEndRule;
}

/**
 * Pure helper computing daily prayer times for an explicit `YYYY-MM-DD` date string
 * in `options.timeZone`, avoiding browser-local day-boundary drift.
 */
export function computePrayerTimesForLocalDate(
  dateStr: string,
  latitude: number,
  longitude: number,
  options?: PrayerCalculationOptions,
): PrayerTimes {
  const tz = options?.timeZone ?? getDeviceTimeZone();
  const coords = new Coordinates(latitude, longitude);
  const params = getCalculationParameters(
    options?.calculationMethod ?? 3,
    options?.asrMadhab ?? 'standard',
  );
  const adhanTimes = new AdhanPrayerTimes(coords, parseLocalDate(dateStr), params);
  return {
    fajr: formatDateToHHMM(adhanTimes.fajr, tz),
    sunrise: formatDateToHHMM(adhanTimes.sunrise, tz),
    dhuhr: formatDateToHHMM(adhanTimes.dhuhr, tz),
    asr: formatDateToHHMM(adhanTimes.asr, tz),
    maghrib: formatDateToHHMM(adhanTimes.maghrib, tz),
    isha: formatDateToHHMM(adhanTimes.isha, tz),
  };
}

/**
 * Pure function determining the active obligatory prayer window and next prayer.
 * Does not call `Date.now()`; `now` is always passed in by the caller.
 */
export function getPrayerState(
  now: Date,
  today: PrayerTimes,
  yesterday: PrayerTimes,
  tomorrow: PrayerTimes,
  options?: PrayerStateOptions,
): PrayerState {
  const ishaEndRule = options?.ishaEndRule ?? DEFAULT_ISHA_END_RULE;
  if (ishaEndRule === 'midnight') {
    throw new Error('Isha end rule "midnight" is not implemented yet.');
  }

  const nowMin = options?.timeZone
    ? currentMinutesInZone(now, options.timeZone)
    : now.getHours() * 60 + now.getMinutes();

  const fajrMin = hhmmToMinutes(today.fajr);
  const sunriseMin = hhmmToMinutes(today.sunrise);
  const dhuhrMin = hhmmToMinutes(today.dhuhr);
  const asrMin = hhmmToMinutes(today.asr);
  const maghribMin = hhmmToMinutes(today.maghrib);
  const ishaMin = hhmmToMinutes(today.isha);
  const tomorrowFajrMin = hhmmToMinutes(tomorrow.fajr);

  if (nowMin < fajrMin) {
    return {
      phase: 'prayer',
      current: 'isha',
      currentStartedAt: yesterday.isha,
      currentEndsAt: today.fajr,
      next: 'fajr',
      nextStartsAt: today.fajr,
      remainingMinutes: fajrMin - nowMin,
    };
  }

  if (nowMin < sunriseMin) {
    return {
      phase: 'prayer',
      current: 'fajr',
      currentStartedAt: today.fajr,
      currentEndsAt: today.sunrise,
      next: 'dhuhr',
      nextStartsAt: today.dhuhr,
      remainingMinutes: sunriseMin - nowMin,
    };
  }

  if (nowMin < dhuhrMin) {
    return {
      phase: 'none',
      current: null,
      currentStartedAt: null,
      currentEndsAt: null,
      next: 'dhuhr',
      nextStartsAt: today.dhuhr,
      remainingMinutes: dhuhrMin - nowMin,
    };
  }

  if (nowMin < asrMin) {
    return {
      phase: 'prayer',
      current: 'dhuhr',
      currentStartedAt: today.dhuhr,
      currentEndsAt: today.asr,
      next: 'asr',
      nextStartsAt: today.asr,
      remainingMinutes: asrMin - nowMin,
    };
  }

  if (nowMin < maghribMin) {
    return {
      phase: 'prayer',
      current: 'asr',
      currentStartedAt: today.asr,
      currentEndsAt: today.maghrib,
      next: 'maghrib',
      nextStartsAt: today.maghrib,
      remainingMinutes: maghribMin - nowMin,
    };
  }

  if (nowMin < ishaMin) {
    return {
      phase: 'prayer',
      current: 'maghrib',
      currentStartedAt: today.maghrib,
      currentEndsAt: today.isha,
      next: 'isha',
      nextStartsAt: today.isha,
      remainingMinutes: ishaMin - nowMin,
    };
  }

  return {
    phase: 'prayer',
    current: 'isha',
    currentStartedAt: today.isha,
    currentEndsAt: tomorrow.fajr,
    next: 'fajr',
    nextStartsAt: tomorrow.fajr,
    remainingMinutes: tomorrowFajrMin + 24 * 60 - nowMin,
  };
}

/**
 * Tahajjud engine: given maghrib and fajr (minutes since midnight),
 * computes midnight and the start of the last third of the night.
 */
export function tahajjudTimes(
  maghribMinutes: number,
  fajrMinutes: number,
): { nightStart: number; midnight: number; lastThirdStart: number } {
  const nightLength = fajrMinutes + 24 * 60 - maghribMinutes;
  const midnight = (maghribMinutes + nightLength / 2) % (24 * 60);
  const lastThirdStart = (maghribMinutes + (2 * nightLength) / 3) % (24 * 60);
  return { nightStart: maghribMinutes, midnight, lastThirdStart };
}

export interface TahajjudWindow {
  nightStart: number;
  midnight: number;
  lastThirdStart: number;
  fajrEnd: number;
  maghribTime: string;
  midnightTime: string;
  lastThirdTime: string;
  fajrTime: string;
}

/**
 * Computes the active Tahajjud night window using `adhan`'s `SunnahTimes`:
 * - If `now` is after midnight and before today's Fajr, uses yesterday's Maghrib -> today's Fajr.
 * - Otherwise, uses today's Maghrib -> tomorrow's Fajr.
 */
export function computeTahajjudWindow(
  now: Date,
  latitude: number,
  longitude: number,
  options?: PrayerCalculationOptions,
): TahajjudWindow {
  const tz = options?.timeZone ?? getDeviceTimeZone();
  const coords = new Coordinates(latitude, longitude);
  const params = getCalculationParameters(
    options?.calculationMethod ?? 3,
    options?.asrMadhab ?? 'standard',
  );

  const todayStr = toLocalDateStr(now, tz);
  const todayDate = parseLocalDate(todayStr);
  const todayAdhan = new AdhanPrayerTimes(coords, todayDate, params);

  // Determine if we are currently in the after-midnight, before-Fajr portion of the night.
  const nowMin = currentMinutesInZone(now, tz);
  const todayFajrMin = hhmmToMinutes(formatDateToHHMM(todayAdhan.fajr, tz));
  const isBeforeFajr = nowMin < todayFajrMin;

  const eveningDate = isBeforeFajr
    ? parseLocalDate(shiftLocalDate(todayStr, -1))
    : todayDate;
  const morningDate = isBeforeFajr
    ? todayDate
    : parseLocalDate(shiftLocalDate(todayStr, 1));

  const eveningAdhan = isBeforeFajr
    ? new AdhanPrayerTimes(coords, eveningDate, params)
    : todayAdhan;
  const morningAdhan = isBeforeFajr
    ? todayAdhan
    : new AdhanPrayerTimes(coords, morningDate, params);

  const sunnah = new SunnahTimes(eveningAdhan);

  const maghribTime = formatDateToHHMM(eveningAdhan.maghrib, tz);
  const midnightTime = formatDateToHHMM(sunnah.middleOfTheNight, tz);
  const lastThirdTime = formatDateToHHMM(sunnah.lastThirdOfTheNight, tz);
  const fajrTime = formatDateToHHMM(morningAdhan.fajr, tz);

  return {
    nightStart: hhmmToMinutes(maghribTime),
    midnight: hhmmToMinutes(midnightTime),
    lastThirdStart: hhmmToMinutes(lastThirdTime),
    fajrEnd: hhmmToMinutes(fajrTime),
    maghribTime,
    midnightTime,
    lastThirdTime,
    fajrTime,
  };
}

export function minutesToHHMM(total: number): string {
  const t = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

/**
 * Named constant defining the night prayer window boundaries (Maghrib to Fajr).
 * Documented in `docs/DECISIONS.md` as an assumption pending scholar review.
 */
export const NIGHT_WINDOW_BOUNDARIES = {
  start: 'maghrib',
  end: 'fajr',
} as const;

export interface NightWindow {
  start: number;
  midnight: number;
  lastThirdStart: number;
  end: number;
  progress: number;
  isInsideWindow: boolean;
  startTime: string;
  midnightTime: string;
  lastThirdTime: string;
  endTime: string;
}

/**
 * Pure function computing the night window (Maghrib to Fajr) and progress.
 * - If `now` is before today's Fajr: window is yesterday's Maghrib -> today's Fajr.
 * - Otherwise: window is today's Maghrib -> tomorrow's Fajr.
 * Does not call `Date.now()`; `now` is always passed in by the caller.
 */
export function getNightWindow(
  now: Date,
  yesterday: PrayerTimes,
  today: PrayerTimes,
  tomorrow: PrayerTimes,
  options?: { timeZone?: string | null },
): NightWindow {
  const nowMin = options?.timeZone
    ? currentMinutesInZone(now, options.timeZone)
    : now.getHours() * 60 + now.getMinutes();

  const todayFajrMin = hhmmToMinutes(today.fajr);
  const isBeforeFajr = nowMin < todayFajrMin;

  const start = isBeforeFajr
    ? hhmmToMinutes(yesterday.maghrib)
    : hhmmToMinutes(today.maghrib);
  const end =
    (isBeforeFajr ? todayFajrMin : hhmmToMinutes(tomorrow.fajr)) + 24 * 60;

  const duration = end - start;
  const midnight = start + duration / 2;
  const lastThirdStart = end - duration / 3;

  const nowContinuous = isBeforeFajr ? nowMin + 24 * 60 : nowMin;
  const rawProgress = duration > 0 ? (nowContinuous - start) / duration : 0;
  const progress = Math.min(1, Math.max(0, rawProgress));
  const isInsideWindow = nowContinuous >= start && nowContinuous <= end;

  return {
    start,
    midnight,
    lastThirdStart,
    end,
    progress,
    isInsideWindow,
    startTime: isBeforeFajr ? yesterday.maghrib : today.maghrib,
    midnightTime: minutesToHHMM(Math.round(midnight)),
    lastThirdTime: minutesToHHMM(Math.round(lastThirdStart)),
    endTime: isBeforeFajr ? today.fajr : tomorrow.fajr,
  };
}
