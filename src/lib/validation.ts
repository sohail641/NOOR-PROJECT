export const LOCATION_HELPER_TEXT =
  'Decimal numbers, latitude first, e.g. 28.6692 and 77.4538 — no commas, degree symbols or spaces.';

export type CoordinateValidationResult =
  | { ok: true; latitude: number; longitude: number }
  | { ok: false; error: string };

const DECIMAL_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;

function parseStrictDecimal(raw: string): number | null {
  if (!raw || raw.length === 0) return null;
  if (!DECIMAL_RE.test(raw)) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export function validateCoordinates(
  rawLatitude: string,
  rawLongitude: string,
): CoordinateValidationResult {
  if (!rawLatitude) {
    return { ok: false, error: 'Latitude is required.' };
  }
  if (!rawLongitude) {
    return { ok: false, error: 'Longitude is required.' };
  }

  const latitude = parseStrictDecimal(rawLatitude);
  if (latitude === null) {
    return {
      ok: false,
      error: 'Latitude must be a decimal number with no commas, degree symbols or spaces.',
    };
  }
  if (latitude < -90 || latitude > 90) {
    return { ok: false, error: 'Latitude must be between -90 and 90.' };
  }

  const longitude = parseStrictDecimal(rawLongitude);
  if (longitude === null) {
    return {
      ok: false,
      error: 'Longitude must be a decimal number with no commas, degree symbols or spaces.',
    };
  }
  if (longitude < -180 || longitude > 180) {
    return { ok: false, error: 'Longitude must be between -180 and 180.' };
  }

  return { ok: true, latitude, longitude };
}

export function isValidCoordinates(
  latitude: number | null | undefined,
  longitude: number | null | undefined,
): boolean {
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

export interface SessionTimestamps {
  started_at: string;
  finished_at: string;
}

export function buildSessionTimestamps(
  startedAt: string | null | undefined,
  now: Date = new Date(),
): SessionTimestamps {
  const finishedMs = now.getTime();
  const finished_at = new Date(finishedMs).toISOString();

  if (!startedAt) {
    return { started_at: finished_at, finished_at };
  }

  const startedMs = Date.parse(startedAt);
  if (Number.isNaN(startedMs) || startedMs > finishedMs) {
    return { started_at: finished_at, finished_at };
  }

  return { started_at: new Date(startedMs).toISOString(), finished_at };
}

const POSITIVE_INT_RE = /^\d+$/;

export function parsePositiveInteger(raw: string): number | null {
  const trimmed = raw.trim();
  if (!POSITIVE_INT_RE.test(trimmed)) return null;
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < 1) return null;
  return value;
}

export function formatLocationSummary(
  latitude: number,
  longitude: number,
  timezone: string,
): string {
  return `Prayer times for ${latitude}, ${longitude} (${timezone})`;
}
