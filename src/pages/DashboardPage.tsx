import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { handleSupabaseError } from '@/lib/errors';
import { useAuth } from '@/lib/auth';
import type {
  Habit,
  HabitLog,
  IslamicContent,
  PrayerName,
  QazaAdjustment,
  QazaCompletion,
  QazaEstimate,
  TahajjudRecord,
} from '@/lib/types';
import {
  computePrayerTimesForLocalDate,
  formatPrayerTime,
  getNightWindow,
  getPrayerState,
  type NightWindow,
  type PrayerState,
  type PrayerTimes,
} from '@/lib/prayer';
import { outstandingPerPrayer, sumQazaAdjustments, sumQazaCompletions } from '@/lib/qaza';
import { isCompleted } from '@/lib/habits';
import { shiftLocalDate, toLocalDateStr } from '@/lib/date';
import { usePrayerSettings } from '@/lib/usePrayerSettings';
import { formatLocationSummary } from '@/lib/validation';
import { TRACKED_SURAH_COUNT } from '@/components/surahCatalog';
import { PrayerHeroCard } from '@/components/PrayerHeroCard';
import { WorshipStatCard } from '@/components/WorshipStatCard';

type DashboardCardKey =
  | 'qaza'
  | 'tasbeeh'
  | 'durood'
  | 'tahajjud'
  | 'content'
  | 'habits'
  | 'surahs';

const CARD_ERROR_TEXT = "Couldn't load this. Tap to retry.";

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-[16px] lg:gap-[20px]" aria-busy="true" aria-label="Loading dashboard">
      <div className="flex flex-col gap-2">
        <div className="h-3 w-48 animate-pulse rounded bg-noor-border/60" />
        <div className="h-10 w-64 animate-pulse rounded-lg bg-noor-border/70 sm:h-12 sm:w-80" />
        <div className="h-4 w-72 animate-pulse rounded bg-noor-border/50" />
      </div>
      <div className="h-[260px] w-full animate-pulse rounded-[22px] border border-noor-border bg-noor-card" />
      <div className="grid grid-cols-2 gap-[9px] lg:grid-cols-3 lg:gap-[16px]">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-[130px] animate-pulse rounded-[16px] border border-noor-border bg-noor-card lg:h-[195px] lg:rounded-[22px]"
          />
        ))}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { session } = useAuth();
  const { settings, hasSavedLocation, loaded: settingsLoaded } = usePrayerSettings();
  const [now, setNow] = useState(new Date());
  const [qazaEstimates, setQazaEstimates] = useState<QazaEstimate[]>([]);
  const [qazaCompletions, setQazaCompletions] = useState<QazaCompletion[]>([]);
  const [qazaAdjustments, setQazaAdjustments] = useState<QazaAdjustment[]>([]);
  const [tahajjud, setTahajjud] = useState<TahajjudRecord | null>(null);
  const [content, setContent] = useState<IslamicContent | null>(null);
  const [tasbeehToday, setTasbeehToday] = useState(0);
  const [tasbeehTarget, setTasbeehTarget] = useState<number | null>(null);
  const [duroodToday, setDuroodToday] = useState(0);
  const [duroodGoal, setDuroodGoal] = useState<number | null>(null);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [surahsReadToday, setSurahsReadToday] = useState(0);
  const [cardErrors, setCardErrors] = useState<Partial<Record<DashboardCardKey, boolean>>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const today = toLocalDateStr(now, settings.timezone);

  const loadDashboard = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    const [
      estRes,
      qazaRes,
      adjRes,
      tahajjudRes,
      contentRes,
      tasbeehRes,
      tasbeehTypesRes,
      duroodRes,
      duroodTypesRes,
      habitsRes,
      habitLogsRes,
      surahRes,
    ] = await Promise.all([
      supabase.from('qaza_estimates').select('*'),
      supabase.from('qaza_completions').select('*'),
      supabase.from('qaza_adjustments').select('*'),
      supabase.from('tahajjud_records').select('*').eq('record_date', today).maybeSingle(),
      supabase.from('islamic_content').select('*').order('day_index'),
      supabase.from('tasbeeh_daily_totals').select('type_id, total').eq('total_date', today),
      supabase.from('tasbeeh_types').select('id, default_target').is('archived_at', null),
      supabase.from('durood_daily_totals').select('type_id, total').eq('total_date', today),
      supabase.from('durood_types').select('id, daily_goal').is('archived_at', null),
      supabase.from('habits').select('*').order('sort_order'),
      supabase.from('habit_logs').select('*').eq('log_date', today),
      supabase.from('surah_reading_history').select('surah_number').eq('read_date', today),
    ]);

    const nextErrors: Partial<Record<DashboardCardKey, boolean>> = {};
    let firstErrorMessage: string | null = null;

    const recordError = (key: DashboardCardKey, err: unknown, action: string) => {
      nextErrors[key] = true;
      if (!firstErrorMessage) {
        firstErrorMessage = handleSupabaseError(err, action);
      } else {
        handleSupabaseError(err, action);
      }
    };

    if (estRes.error || qazaRes.error || adjRes.error) {
      recordError(
        'qaza',
        estRes.error ?? qazaRes.error ?? adjRes.error,
        'load Qaza summary',
      );
    } else {
      setQazaEstimates(estRes.data ?? []);
      setQazaCompletions(qazaRes.data ?? []);
      setQazaAdjustments(adjRes.data ?? []);
    }

    if (tahajjudRes.error) {
      recordError('tahajjud', tahajjudRes.error, 'load Tahajjud record');
    } else {
      setTahajjud(tahajjudRes.data ?? null);
    }

    if (contentRes.error) {
      recordError('content', contentRes.error, 'load daily reminder');
    } else if (contentRes.data && contentRes.data.length > 0) {
      const dayOfYear = Math.floor(
        (new Date().getTime() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000,
      );
      setContent(contentRes.data[dayOfYear % contentRes.data.length]);
    } else {
      setContent(null);
    }

    if (tasbeehRes.error || tasbeehTypesRes.error) {
      recordError(
        'tasbeeh',
        tasbeehRes.error ?? tasbeehTypesRes.error,
        'load Tasbeeh summary',
      );
    } else {
      const rows = tasbeehRes.data ?? [];
      setTasbeehToday(rows.reduce((s, r) => s + r.total, 0));
      const targetMap = new Map((tasbeehTypesRes.data ?? []).map((t) => [t.id, t.default_target]));
      const usedTypeIds = new Set(rows.filter((r) => r.total > 0).map((r) => r.type_id));
      let summedTarget = 0;
      for (const id of usedTypeIds) {
        summedTarget += targetMap.get(id) ?? 0;
      }
      setTasbeehTarget(summedTarget > 0 ? summedTarget : null);
    }

    if (duroodRes.error || duroodTypesRes.error) {
      recordError(
        'durood',
        duroodRes.error ?? duroodTypesRes.error,
        'load Durood summary',
      );
    } else {
      const rows = duroodRes.data ?? [];
      setDuroodToday(rows.reduce((s, r) => s + r.total, 0));
      const goalMap = new Map((duroodTypesRes.data ?? []).map((t) => [t.id, t.daily_goal]));
      const usedTypeIds = new Set(rows.filter((r) => r.total > 0).map((r) => r.type_id));
      let summedGoal = 0;
      for (const id of usedTypeIds) {
        summedGoal += goalMap.get(id) ?? 0;
      }
      setDuroodGoal(summedGoal > 0 ? summedGoal : null);
    }

    if (habitsRes.error || habitLogsRes.error) {
      recordError(
        'habits',
        habitsRes.error ?? habitLogsRes.error,
        'load habit summary',
      );
    } else {
      setHabits(habitsRes.data ?? []);
      setHabitLogs(habitLogsRes.data ?? []);
    }

    if (surahRes.error) {
      recordError('surahs', surahRes.error, 'load Surah reading summary');
    } else {
      setSurahsReadToday(new Set((surahRes.data ?? []).map((r) => r.surah_number)).size);
    }

    if (firstErrorMessage) {
      toast.error(firstErrorMessage);
    }
    setCardErrors(nextErrors);
    setLoading(false);
  }, [session, today]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const prayerBundle: { times: PrayerTimes; state: PrayerState; night: NightWindow } | null = useMemo(() => {
    if (!hasSavedLocation) return null;
    const opts = {
      calculationMethod: settings.calculation_method,
      asrMadhab: settings.asr_madhab,
      timeZone: settings.timezone,
    };
    const todayTimes = computePrayerTimesForLocalDate(today, settings.latitude, settings.longitude, opts);
    const yesterdayTimes = computePrayerTimesForLocalDate(
      shiftLocalDate(today, -1),
      settings.latitude,
      settings.longitude,
      opts,
    );
    const tomorrowTimes = computePrayerTimesForLocalDate(
      shiftLocalDate(today, 1),
      settings.latitude,
      settings.longitude,
      opts,
    );
    const state = getPrayerState(now, todayTimes, yesterdayTimes, tomorrowTimes, {
      timeZone: settings.timezone,
    });
    const night = getNightWindow(now, yesterdayTimes, todayTimes, tomorrowTimes);
    return { times: todayTimes, state, night };
  }, [now, today, settings, hasSavedLocation]);

  const times = prayerBundle?.times ?? null;
  const prayerState = prayerBundle?.state ?? null;
  const nightWindow = prayerBundle?.night ?? null;

  const hijriDate = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
        timeZone: settings.timezone,
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(now);
    } catch {
      return '';
    }
  }, [now, settings.timezone]);

  const gregorianDate = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en', {
        timeZone: settings.timezone,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(now);
    } catch {
      return now.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }
  }, [now, settings.timezone]);

  const qazaSummary = useMemo(() => {
    const estMap = new Map<PrayerName, number>();
    for (const e of qazaEstimates) {
      estMap.set(e.prayer, e.estimated_outstanding);
    }
    const compMap = sumQazaCompletions(qazaCompletions);
    const adjMap = sumQazaAdjustments(qazaAdjustments);
    const rows = outstandingPerPrayer(estMap, compMap, adjMap);
    const remaining = rows.reduce((sum, r) => sum + r.remaining, 0);
    const completed = Array.from(compMap.values()).reduce((sum, n) => sum + n, 0);
    return { remaining, completed };
  }, [qazaEstimates, qazaCompletions, qazaAdjustments]);

  const habitsDoneToday = useMemo(() => {
    return habits.filter((h) => {
      const log = habitLogs.find((l) => l.habit_id === h.id && l.log_date === today);
      return isCompleted(h, log);
    }).length;
  }, [habits, habitLogs, today]);

  if (loading || !settingsLoaded) return <DashboardSkeleton />;

  const tasbeehSubtitle = tasbeehTarget
    ? `of ${tasbeehTarget.toLocaleString()} target`
    : 'Counts recorded today';
  const duroodSubtitle = duroodGoal
    ? `of ${duroodGoal.toLocaleString()} daily goal`
    : 'Salawat recorded today';

  return (
    <div className="flex flex-col gap-[16px] lg:gap-[20px]">
      {/* Greeting & Today's Date */}
      <div className="animate-noor-enter flex flex-col gap-[12px] lg:flex-row lg:items-center lg:justify-between lg:gap-[20px]">
        <div className="flex flex-col gap-[5px] lg:gap-[6px]">
          <div className="hidden items-center gap-2.5 lg:flex">
            <span className="h-[2px] w-5 bg-noor-olive-dark" />
            <p className="text-[10px] font-semibold uppercase tracking-[1.6px] text-noor-ink-primary">
              YOUR PERSONAL WORSHIP JOURNAL
            </p>
          </div>
          <p className="text-[9px] font-semibold uppercase tracking-[1.3px] text-noor-ink-primary lg:hidden">
            {gregorianDate}
            {hijriDate ? `  /  ${hijriDate}` : ''}
          </p>
          <h1 className="font-fraunces text-[32px] font-bold leading-[38px] tracking-[-0.8px] text-noor-ink-primary lg:text-[51px] lg:leading-[56px] lg:tracking-[-1.2px]">
            Assalamu alaikum
          </h1>
          <p className="text-[12px] font-normal text-noor-ink-secondary lg:text-[14px]">
            A quieter, more intentional journey of remembrance.
          </p>
        </div>

        <div className="hidden shrink-0 items-center gap-[11px] border-l border-noor-border pl-4 lg:flex">
          <img src="/assets/icons/calendar.svg" alt="" width={19} height={19} className="h-[19px] w-[19px]" />
          <div className="flex flex-col gap-[4px] leading-none">
            {hijriDate && <p className="text-[12px] font-semibold text-noor-ink-primary">{hijriDate}</p>}
            <p className="text-[11px] font-normal text-noor-ink-secondary">{gregorianDate}</p>
          </div>
        </div>
      </div>

      {/* Combined Prayer Hero + Today's Prayer Times Card */}
      <PrayerHeroCard
        hasSavedLocation={hasSavedLocation}
        prayerState={prayerState}
        times={times}
        latitude={settings.latitude}
        longitude={settings.longitude}
        timezone={settings.timezone}
      />

      {/* Your worship today */}
      <div className="flex items-center justify-between gap-[10px] border-b border-noor-border pb-2">
        <h2 className="font-fraunces text-[20px] font-bold leading-[23px] tracking-[-0.5px] text-noor-ink-primary lg:text-[21px] lg:leading-[24px] lg:tracking-[-0.4px]">
          Your worship today
        </h2>
        <p className="hidden text-[12px] font-normal text-noor-ink-secondary lg:block">Progress is personal.</p>
      </div>

      {/* Desktop 2x3 Grid */}
      <div className="animate-noor-enter hidden [animation-delay:80ms] lg:flex lg:flex-col lg:gap-[16px]">
        <div className="grid grid-cols-3 gap-[16px]">
          <WorshipStatCard
            iconSrc="/assets/icons/qaza.svg"
            title="Qaza Salah"
            to="/qaza"
            metric={qazaSummary.remaining.toLocaleString()}
            subtitle="Estimated prayers remaining"
            secondaryNote={`${qazaSummary.completed.toLocaleString()} logged completions`}
            ctaLabel="View Qaza"
            insetTone="warm"
            iconBoxTone="amber"
            cardTone="amberBorder"
            errorMessage={cardErrors.qaza ? CARD_ERROR_TEXT : undefined}
            onRetry={loadDashboard}
            compactMobile
          />
          <WorshipStatCard
            iconSrc="/assets/icons/beads.svg"
            title="Tasbeeh"
            to="/tasbeeh"
            metric={`${tasbeehToday.toLocaleString()}`}
            subtitle={tasbeehSubtitle}
            progress={tasbeehTarget ? Math.min(1, tasbeehToday / tasbeehTarget) : undefined}
            ctaLabel="Resume counting"
            ctaVariant="amber"
            insetTone="olive"
            iconBoxTone="olive"
            errorMessage={cardErrors.tasbeeh ? CARD_ERROR_TEXT : undefined}
            onRetry={loadDashboard}
            compactMobile
          />
          <WorshipStatCard
            iconSrc="/assets/icons/heart.svg"
            title="Durood"
            to="/durood"
            metric={`${duroodToday.toLocaleString()}`}
            subtitle={duroodSubtitle}
            progress={duroodGoal ? Math.min(1, duroodToday / duroodGoal) : undefined}
            ctaLabel="Open Durood"
            insetTone="warm"
            iconBoxTone="amber"
            errorMessage={cardErrors.durood ? CARD_ERROR_TEXT : undefined}
            onRetry={loadDashboard}
            compactMobile
          />
        </div>

        <div className="grid grid-cols-3 gap-[16px]">
          <WorshipStatCard
            iconSrc="/assets/icons/crescent.svg"
            title="Tonight's Tahajjud"
            to="/tahajjud"
            eyebrow="LAST THIRD BEGINS"
            metric={
              nightWindow
                ? formatPrayerTime(nightWindow.lastThirdTime)
                : tahajjud?.completed
                  ? 'Completed'
                  : 'Set location'
            }
            subtitle={
              nightWindow
                ? `Ends at Fajr, ${formatPrayerTime(nightWindow.endTime)}`
                : 'Add location in Settings for night times'
            }
            ctaLabel="Set reminder"
            insetTone="warm"
            iconBoxTone="amber"
            errorMessage={cardErrors.tahajjud ? CARD_ERROR_TEXT : undefined}
            onRetry={loadDashboard}
          />

          <div className="flex min-h-[195px] flex-col justify-between gap-[12px] rounded-[22px] border border-noor-border-accent/85 border-b-2 border-b-noor-border-accent bg-noor-surface-remembrance px-[18px] py-[16px] shadow-card transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-noor-border-accent hover:bg-noor-surface-remembrance-hover hover:shadow-card-hover hover:ring-1 hover:ring-noor-border-accent/35">
            <div className="flex items-center gap-[8px]">
              <span className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-[10px] bg-noor-surface-badge/85">
                <img src="/assets/icons/book.svg" alt="" width={15} height={15} className="h-[15px] w-[15px]" />
              </span>
              <span className="flex-1 text-[13px] font-semibold text-noor-ink-primary">
                A moment of remembrance
              </span>
              <Link
                to="/motivation"
                aria-label="Open daily reminders"
                className="-mr-2 -mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-noor-surface-badge/50"
              >
                <img src="/assets/icons/save.svg" alt="" width={15} height={15} className="h-[15px] w-[15px]" />
              </Link>
            </div>

            {cardErrors.content ? (
              <div className="rounded-[12px] border border-noor-error/40 bg-noor-error/10 p-3">
                <p className="text-xs font-medium text-noor-error">{CARD_ERROR_TEXT}</p>
                <button
                  type="button"
                  onClick={loadDashboard}
                  className="mt-2 inline-flex min-h-[44px] items-center rounded-[8px] border border-noor-error/40 bg-noor-card px-3 py-2 text-xs font-semibold text-noor-ink-primary transition-colors hover:bg-noor-surface"
                >
                  Tap to retry
                </button>
              </div>
            ) : content ? (
              <Link to="/motivation" className="flex flex-col gap-[10px]">
                {content.arabic && (
                  <p
                    className="rounded-[12px] bg-noor-surface-badge/70 px-3.5 py-2 text-right font-amiri text-[26px] leading-normal text-noor-ink-primary"
                    dir="auto"
                  >
                    {content.arabic}
                  </p>
                )}
                <p className="line-clamp-2 border-l-2 border-noor-border pl-3 text-[12px] font-normal leading-relaxed text-noor-ink-primary">
                  “{content.translation}”
                </p>
                <p className="text-[9px] font-semibold uppercase tracking-[1.05px] text-noor-ink-primary">
                  {content.source}
                </p>
              </Link>
            ) : (
              <Link
                to="/motivation"
                className="inline-flex min-h-[44px] items-center border-l-2 border-noor-border pl-3 text-[12px] text-noor-ink-secondary hover:text-noor-ink-primary"
              >
                Open daily reminders for Quranic ayahs, verified hadith, and reflection prompts.
              </Link>
            )}
          </div>

          <WorshipStatCard
            iconSrc="/assets/icons/check.svg"
            title="Daily habits"
            to="/habits"
            metric={`${habitsDoneToday} / ${habits.length}`}
            subtitle="Habits completed today"
            progress={habits.length > 0 ? habitsDoneToday / habits.length : undefined}
            ctaLabel="View checklist"
            insetTone="warm"
            iconBoxTone="amber"
            errorMessage={cardErrors.habits ? CARD_ERROR_TEXT : undefined}
            onRetry={loadDashboard}
          />
        </div>

        <div className="grid grid-cols-2 gap-[16px]">
          <WorshipStatCard
            iconSrc="/assets/icons/book.svg"
            title="Surah Al-Mulk & Al-Waqi'ah"
            to="/surahs"
            metric={`${surahsReadToday} / ${TRACKED_SURAH_COUNT}`}
            subtitle="Surahs read today"
            progress={TRACKED_SURAH_COUNT > 0 ? surahsReadToday / TRACKED_SURAH_COUNT : undefined}
            ctaLabel="Open Surahs"
            insetTone="warm"
            iconBoxTone="amber"
            errorMessage={cardErrors.surahs ? CARD_ERROR_TEXT : undefined}
            onRetry={loadDashboard}
          />
          <WorshipStatCard
            iconSrc="/assets/icons/calendar.svg"
            title="Prayer calendar"
            to="/calendar"
            metric="Daily Log"
            subtitle="Track on-time & missed Salah"
            ctaLabel="View calendar"
            insetTone="warm"
            iconBoxTone="amber"
          />
        </div>
      </div>

      {/* Mobile Layout (2x2 compact grid + Surahs + Tahajjud + Daily Quran reminder) */}
      <div className="flex flex-col gap-[17px] lg:hidden">
        <div className="grid grid-cols-2 gap-[9px]">
          <WorshipStatCard
            iconSrc="/assets/icons/qaza.svg"
            title="Qaza Salah"
            to="/qaza"
            metric={qazaSummary.remaining.toLocaleString()}
            subtitle="Estimated remaining"
            ctaLabel="View Qaza"
            errorMessage={cardErrors.qaza ? CARD_ERROR_TEXT : undefined}
            onRetry={loadDashboard}
            compactMobile
          />
          <WorshipStatCard
            iconSrc="/assets/icons/beads.svg"
            title="Tasbeeh"
            to="/tasbeeh"
            metric={`${tasbeehToday.toLocaleString()}`}
            subtitle={tasbeehSubtitle}
            ctaLabel="Resume counting"
            errorMessage={cardErrors.tasbeeh ? CARD_ERROR_TEXT : undefined}
            onRetry={loadDashboard}
            compactMobile
          />
          <WorshipStatCard
            iconSrc="/assets/icons/heart.svg"
            title="Durood"
            to="/durood"
            metric={`${duroodToday.toLocaleString()}`}
            subtitle={duroodSubtitle}
            ctaLabel="Open Durood"
            errorMessage={cardErrors.durood ? CARD_ERROR_TEXT : undefined}
            onRetry={loadDashboard}
            compactMobile
          />
          <WorshipStatCard
            iconSrc="/assets/icons/check.svg"
            title="Daily habits"
            to="/habits"
            metric={`${habitsDoneToday} / ${habits.length}`}
            subtitle="Completed today"
            ctaLabel="View checklist"
            errorMessage={cardErrors.habits ? CARD_ERROR_TEXT : undefined}
            onRetry={loadDashboard}
            compactMobile
          />
        </div>

        {cardErrors.surahs ? (
          <div className="rounded-[16px] border border-noor-error/40 bg-noor-error/10 p-4">
            <p className="text-xs font-medium text-noor-error">
              Surah Al-Mulk &amp; Al-Waqi&apos;ah: {CARD_ERROR_TEXT}
            </p>
            <button
              type="button"
              onClick={loadDashboard}
              className="mt-2 inline-flex min-h-[44px] items-center rounded-[8px] border border-noor-error/40 bg-noor-card px-3 py-2 text-xs font-semibold text-noor-ink-primary"
            >
              Tap to retry
            </button>
          </div>
        ) : (
          <Link
            to="/surahs"
            className="flex min-h-[64px] flex-col gap-[8px] rounded-[16px] border border-noor-border-accent/85 bg-noor-card p-[16px] shadow-card transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-noor-border-accent hover:bg-noor-card-hover hover:shadow-card-hover"
          >
            <div className="flex items-center gap-[10px]">
              <img src="/assets/icons/book.svg" alt="" width={19} height={19} className="h-[19px] w-[19px] shrink-0" />
              <span className="flex-1 text-[13px] font-semibold text-noor-ink-primary">
                Surah Al-Mulk &amp; Al-Waqi&apos;ah
              </span>
              <span className="text-[16px] font-medium text-noor-ink-primary">
                {surahsReadToday} / {TRACKED_SURAH_COUNT}
              </span>
            </div>
            <p className="text-[12px] font-normal text-noor-ink-secondary">Read today &amp; manage daily reminders</p>
          </Link>
        )}

        {cardErrors.tahajjud ? (
          <div className="rounded-[16px] border border-noor-error/40 bg-noor-error/10 p-4">
            <p className="text-xs font-medium text-noor-error">
              Tonight&apos;s Tahajjud: {CARD_ERROR_TEXT}
            </p>
            <button
              type="button"
              onClick={loadDashboard}
              className="mt-2 inline-flex min-h-[44px] items-center rounded-[8px] border border-noor-error/40 bg-noor-card px-3 py-2 text-xs font-semibold text-noor-ink-primary"
            >
              Tap to retry
            </button>
          </div>
        ) : (
          <Link
            to="/tahajjud"
            className="flex min-h-[64px] flex-col gap-[8px] rounded-[16px] border border-noor-border-accent/85 bg-noor-card p-[16px] shadow-card transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-noor-border-accent hover:bg-noor-card-hover hover:shadow-card-hover"
          >
            <div className="flex items-center gap-[10px]">
              <img
                src="/assets/icons/mobile-crescent.svg"
                alt=""
                width={19}
                height={19}
                className="h-[19px] w-[19px] shrink-0"
              />
              <span className="flex-1 text-[13px] font-semibold text-noor-ink-primary">
                Tonight&apos;s Tahajjud
              </span>
              <span className="text-[16px] font-medium text-noor-ink-primary">
                {nightWindow ? formatPrayerTime(nightWindow.lastThirdTime) : '—'}
              </span>
            </div>
            <p className="text-[12px] font-normal text-noor-ink-secondary">
              {nightWindow
                ? `Last third begins · ends at Fajr, ${formatPrayerTime(nightWindow.endTime)}`
                : 'Add location in Settings for local night times'}
            </p>
          </Link>
        )}

        {cardErrors.content ? (
          <div className="rounded-[16px] border border-noor-error/40 bg-noor-error/10 p-4">
            <p className="text-xs font-medium text-noor-error">
              A moment of remembrance: {CARD_ERROR_TEXT}
            </p>
            <button
              type="button"
              onClick={loadDashboard}
              className="mt-2 inline-flex min-h-[44px] items-center rounded-[8px] border border-noor-error/40 bg-noor-card px-3 py-2 text-xs font-semibold text-noor-ink-primary"
            >
              Tap to retry
            </button>
          </div>
        ) : (
          <Link
            to="/motivation"
            className="flex min-h-[64px] flex-col gap-[8px] rounded-[16px] border border-noor-border-accent/85 bg-noor-surface-remembrance p-[16px] shadow-card transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-noor-border-accent hover:bg-noor-surface-remembrance-hover hover:shadow-card-hover"
          >
            <p className="text-[9px] font-semibold uppercase tracking-[1.3px] text-noor-ink-primary">
              A MOMENT OF REMEMBRANCE
            </p>
            {content ? (
              <>
                {content.arabic && (
                  <p className="font-amiri text-right text-[25px] leading-normal text-noor-ink-primary" dir="auto">
                    {content.arabic}
                  </p>
                )}
                <p className="text-[12px] font-normal text-noor-ink-primary">“{content.translation}”</p>
                <p className="text-[9px] font-semibold uppercase tracking-[0.8px] text-noor-ink-primary">
                  {content.source}
                </p>
              </>
            ) : (
              <p className="text-[12px] text-noor-ink-secondary">
                Open daily reminders for Quranic ayahs and verified hadith.
              </p>
            )}
          </Link>
        )}
      </div>

      {/* Dashboard Footer */}
      <div className="flex flex-wrap items-center justify-between gap-[12px] text-noor-ink-secondary">
        <p className="text-[9px] font-semibold uppercase tracking-[1.4px]">
          NOOR  /  YOUR PRIVATE WORSHIP JOURNAL
        </p>
        <p className="hidden text-[10px] font-normal lg:block">
          {hasSavedLocation
            ? formatLocationSummary(settings.latitude, settings.longitude, settings.timezone)
            : 'Private by design'}
        </p>
      </div>
    </div>
  );
}
