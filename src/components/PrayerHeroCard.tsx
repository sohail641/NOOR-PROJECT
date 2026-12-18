import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { formatPrayerTime, type PrayerState, type PrayerTimes } from '@/lib/prayer';
import { formatLocationSummary } from '@/lib/validation';
import { Card } from '@/components/ui';

const FIVE_PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

const PRAYER_ARABIC: Record<(typeof FIVE_PRAYERS)[number], string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

interface PrayerHeroCardProps {
  hasSavedLocation: boolean;
  prayerState: PrayerState | null;
  times: PrayerTimes | null;
  latitude: number;
  longitude: number;
  timezone: string;
}

/** Splits formatted time like "12:17 PM" into ["12:17", "PM"] so narrow 360px cells never wrap awkwardly. */
function splitTimeParts(formatted: string): { time: string; period: string } {
  const parts = formatted.trim().split(/\s+/);
  if (parts.length >= 2) {
    return { time: parts[0], period: parts.slice(1).join(' ') };
  }
  return { time: formatted, period: '' };
}

/**
 * Combined Olive Prayer Hero + Today's Prayer Times card,
 * preserving current-prayer + next-prayer state and missing-location fallback.
 */
export function PrayerHeroCard({
  hasSavedLocation,
  prayerState,
  times,
  latitude,
  longitude,
  timezone,
}: PrayerHeroCardProps) {
  if (!hasSavedLocation || !prayerState || !times) {
    return (
      <Card className="border-noor-olive-dark bg-noor-olive-soft p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[1.4px] text-noor-ink-secondary">
              Location required
            </p>
            <h2 className="mt-1 font-fraunces text-2xl font-bold text-noor-ink-primary">
              Set your location in Settings
            </h2>
            <p className="mt-1 text-sm text-noor-ink-secondary">
              Add your latitude and longitude in Settings to see accurate local prayer times on your dashboard.
            </p>
          </div>
          <Link
            to="/settings"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-[10px] bg-noor-amber px-4 py-2.5 text-xs font-semibold text-noor-ink-deep transition-colors duration-150 hover:bg-noor-amber-hover"
          >
            <MapPin className="h-4 w-4" /> Go to Settings
          </Link>
        </div>
      </Card>
    );
  }

  const remainingHours = Math.floor(prayerState.remainingMinutes / 60);
  const remainingMins = prayerState.remainingMinutes % 60;
  const countdownText = `${remainingHours}H ${remainingMins}M`;

  return (
    <div className="animate-noor-enter group overflow-hidden rounded-[16px] border border-noor-border-accent/85 bg-noor-card shadow-card transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-noor-border-accent hover:shadow-card-hover hover:ring-1 hover:ring-noor-border-accent/35 sm:rounded-[22px]">
      {/* Olive Hero Section */}
      <div className="relative overflow-hidden bg-noor-olive-hero p-[20px] text-noor-ink-deep transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:bg-noor-olive-hero-hover sm:min-h-[220px] sm:px-[28px] sm:py-[26px]">
        <img
          src="/assets/overview-hero-ornament.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-px top-1/2 hidden h-[235px] w-[560px] max-w-none -translate-y-1/2 transition-transform duration-300 ease-out group-hover:scale-[1.03] sm:block"
        />
        <img
          src="/assets/mobile-hero-ornament.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -top-px right-0 h-[195px] w-[175px] max-w-none transition-transform duration-300 ease-out group-hover:scale-[1.03] sm:hidden"
        />

        <div className="relative z-10 flex max-w-[235px] flex-col gap-[8px] sm:max-w-none sm:gap-[10px]">
          <div className="flex items-center gap-[8px]">
            <img
              src="/assets/icons/moon.svg"
              alt=""
              width={16}
              height={16}
              className="hidden h-[16px] w-[16px] shrink-0 sm:block"
            />
            <span className="text-[9px] font-semibold uppercase tracking-[1.3px] text-noor-ink-deep sm:text-[10px] sm:tracking-[1.6px]">
              {prayerState.phase === 'prayer' ? 'CURRENT PRAYER  /  SALAH' : 'UP NEXT  /  SALAH'}
            </span>
          </div>

          {prayerState.phase === 'prayer' && prayerState.current && prayerState.currentEndsAt ? (
            <>
              <div className="flex items-baseline gap-3.5">
                <p className="font-fraunces text-[40px] font-bold capitalize leading-[46px] tracking-[-1px] text-noor-ink-deep sm:text-[50px] sm:leading-[56px] sm:tracking-[-1.5px]">
                  {prayerState.current}
                </p>
                <span className="font-amiri text-[26px] leading-none text-noor-ink-deep sm:text-[32px]" dir="rtl">
                  {PRAYER_ARABIC[prayerState.current]}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-[10px] sm:gap-[12px]">
                <span className="text-[17px] font-medium leading-normal text-noor-ink-deep sm:text-[19px]">
                  Ends at {formatPrayerTime(prayerState.currentEndsAt)}
                </span>
                <span className="text-[9px] font-semibold uppercase tracking-[1.3px] text-noor-ink-deep sm:rounded-[5px] sm:bg-noor-amber sm:px-[10px] sm:py-[5px] sm:text-[10px] sm:tracking-[0.55px]">
                  ENDS IN {countdownText}
                </span>
              </div>
            </>
          ) : (
            <>
              <p className="font-fraunces text-[28px] font-bold leading-tight tracking-[-0.8px] text-noor-ink-deep sm:text-[36px] sm:leading-[44px] sm:tracking-[-1px]">
                No obligatory prayer now
              </p>
              <div className="flex flex-wrap items-center gap-[10px] sm:gap-[12px]">
                <span className="text-[9px] font-semibold uppercase tracking-[1.3px] text-noor-ink-deep sm:rounded-[5px] sm:bg-noor-amber sm:px-[10px] sm:py-[5px] sm:text-[10px] sm:tracking-[0.55px]">
                  <span className="capitalize">{prayerState.next}</span> IN {countdownText}
                </span>
              </div>
            </>
          )}

          <p className="text-[11px] font-medium text-noor-ink-deep sm:text-[12px]">
            Next: <span className="capitalize font-semibold">{prayerState.next}</span> at{' '}
            {formatPrayerTime(prayerState.nextStartsAt)}
          </p>
          <p className="text-[11px] font-medium text-noor-ink-deep sm:text-[12px]">
            {formatLocationSummary(latitude, longitude, timezone)}
          </p>
        </div>
      </div>

      {/* Today's Prayer Times Strip (integrated bottom half) */}
      <div className="flex flex-col gap-[9px] px-[10px] py-[12px] sm:gap-[11px] sm:px-[22px] sm:py-[15px]">
        <div className="flex items-center justify-between gap-[10px]">
          <h2 className="font-fraunces text-[14px] font-bold leading-[16px] text-noor-ink-primary sm:text-[15px] sm:leading-[18px]">
            Today&apos;s prayer times
          </h2>
          <span className="hidden text-[9px] font-semibold uppercase tracking-[1.1px] text-noor-ink-secondary sm:inline">
            {timezone}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-[4px] sm:gap-[10px]">
          {FIVE_PRAYERS.map((p) => {
            const isCurrent = prayerState.current === p;
            const isNext = prayerState.next === p;
            const formatted = formatPrayerTime(times[p]);
            const { time, period } = splitTimeParts(formatted);
            return (
              <div
                key={p}
                className={`flex flex-col items-center gap-[3px] rounded-[8px] px-[2px] py-[6px] transition-all duration-150 ease-out hover:-translate-y-px hover:shadow-gold-sm sm:items-start sm:rounded-[10px] sm:px-[14px] sm:py-[9px] ${
                  isCurrent
                    ? 'border border-noor-olive-active-border bg-noor-olive-soft text-noor-ink-primary'
                    : 'border border-transparent bg-noor-card-hover text-noor-ink-secondary sm:border-noor-border'
                }`}
              >
                <div className="flex w-full items-center justify-center gap-[6px] sm:justify-between">
                  <span className="text-[9px] font-medium capitalize sm:text-[11px]">
                    {p}
                  </span>
                  {isCurrent ? (
                    <span className="hidden text-[8px] font-semibold tracking-[0.6px] text-noor-ink-primary sm:inline">
                      NOW
                    </span>
                  ) : isNext ? (
                    <span className="hidden text-[8px] font-semibold tracking-[0.6px] text-noor-ink-primary sm:inline">
                      NEXT
                    </span>
                  ) : null}
                </div>
                <p className="whitespace-nowrap text-[11px] font-semibold text-noor-ink-primary sm:text-[16px] sm:font-medium">
                  <span>{time}</span>
                  {period && (
                    <span className="ml-0.5 text-[8px] font-medium text-noor-ink-secondary sm:ml-1 sm:text-[12px] sm:text-noor-ink-primary">
                      {period}
                    </span>
                  )}
                </p>
              </div>
            );
          })}
        </div>
        <p className="text-[9px] font-normal text-noor-ink-secondary sm:hidden">
          Fajr is AM. Dhuhr and later prayers are PM.
        </p>
      </div>
    </div>
  );
}
