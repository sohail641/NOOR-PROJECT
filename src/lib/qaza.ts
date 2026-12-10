import { OBLIGATORY_PRAYERS, type ObligatoryPrayer } from './prayer';
import { parseLocalDate, toLocalDateStr } from './date';

/**
 * Qaza engine — estimates outstanding missed obligatory prayers.
 *
 * Rules (documented assumptions, adjustable by the user):
 * - Estimates start from a chosen start date and run to today.
 * - Each prayer has a "weekly frequency" (0–7): how many days a week it was
 *   likely missed. 7 = missed every day, 0 = never missed.
 * - Ramadan days can be excluded (many scholars hold travellers/illness rules
 *   differ; user decides).
 * - Days after the user's start-of-obligation date only are counted.
 * - Estimates are explicitly presented as estimates, never as facts.
 */

export interface QazaInput {
  startDate: string; // YYYY-MM-DD — first day obligatory prayer applied
  endDate?: string; // default today
  ramadanExcluded: boolean;
  perPrayer: Record<ObligatoryPrayer, { weeklyFrequency: number }>;
}

export interface QazaPerPrayerResult {
  prayer: ObligatoryPrayer;
  totalDays: number;
  missedEstimate: number;
}

export interface QazaResult {
  daysCounted: number;
  perPrayer: QazaPerPrayerResult[];
  totalOutstanding: number;
}

const PRAYER_ORDER: ObligatoryPrayer[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

function isRamadan(d: Date): boolean {
  // Hijri month 9 — use Intl Islamic Umm al-Qura calendar.
  try {
    const parts = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
      month: 'numeric',
    }).formatToParts(d);
    const monthVal = parts.find((p) => p.type === 'month')?.value;
    if (monthVal) return Number(monthVal) === 9;
    const hijri = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
    }).format(d);
    const month = Number(hijri.split('/')[1] ?? hijri.split('-')[1]);
    return month === 9;
  } catch {
    return false;
  }
}

/** Returns list of dates from start (inclusive) to end (inclusive). */
export function dateRange(startStr: string, endStr: string): string[] {
  const start = parseLocalDate(startStr);
  const end = parseLocalDate(endStr);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return [];
  }
  const out: string[] = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    out.push(toLocalDateStr(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return out;
}

export function estimateQaza(input: QazaInput): QazaResult {
  const endDate = input.endDate ?? toLocalDateStr(new Date());
  const dates = dateRange(input.startDate, endDate);

  const perPrayer: QazaPerPrayerResult[] = PRAYER_ORDER.map((prayer) => {
    const { weeklyFrequency } = input.perPrayer[prayer];
    let missed = 0;
    for (const dateStr of dates) {
      const d = parseLocalDate(dateStr);
      if (input.ramadanExcluded && isRamadan(d)) continue;
      missed += weeklyFrequency / 7;
    }
    return {
      prayer,
      totalDays: dates.length,
      missedEstimate: Math.floor(missed),
    };
  });

  const totalOutstanding = perPrayer.reduce((sum, p) => sum + p.missedEstimate, 0);
  return { daysCounted: dates.length, perPrayer, totalOutstanding };
}

export interface OutstandingSummary {
  prayer: ObligatoryPrayer;
  estimated: number;
  completed: number;
  adjusted: number;
  remaining: number;
}

/** Sums `count` (defaulting to 1 for legacy rows) per prayer. */
export function sumQazaCompletions(
  completions: Array<{ prayer: ObligatoryPrayer; count?: number | null }>,
): Map<ObligatoryPrayer, number> {
  const map = new Map<ObligatoryPrayer, number>();
  for (const c of completions) {
    const qty = typeof c.count === 'number' && c.count > 0 ? c.count : 1;
    map.set(c.prayer, (map.get(c.prayer) ?? 0) + qty);
  }
  return map;
}

/** Sums manual adjustment deltas per prayer. */
export function sumQazaAdjustments(
  adjustments: Array<{ prayer: ObligatoryPrayer; delta: number }>,
): Map<ObligatoryPrayer, number> {
  const map = new Map<ObligatoryPrayer, number>();
  for (const a of adjustments) {
    map.set(a.prayer, (map.get(a.prayer) ?? 0) + a.delta);
  }
  return map;
}

export function outstandingPerPrayer(
  estimates: Map<ObligatoryPrayer, number>,
  completions: Map<ObligatoryPrayer, number>,
  adjustments: Map<ObligatoryPrayer, number>,
): OutstandingSummary[] {
  return PRAYER_ORDER.map((prayer) => {
    const estimated = estimates.get(prayer) ?? 0;
    const completed = completions.get(prayer) ?? 0;
    const adjusted = adjustments.get(prayer) ?? 0;
    return {
      prayer,
      estimated,
      completed,
      adjusted,
      remaining: Math.max(0, estimated + adjusted - completed),
    };
  });
}

/** Generates a random UUIDv4 idempotency key for client-side duplicate protection. */
export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback using crypto.getRandomValues (RFC 4122 v4)
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export { OBLIGATORY_PRAYERS };
