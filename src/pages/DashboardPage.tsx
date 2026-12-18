import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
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
import { PrayerHeroCard } from '@/components/PrayerHeroCard';
import { WorshipStatCard } from '@/components/WorshipStatCard';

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
  const [duroodToday, setDuroodToday] = useState(0);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [surahsReadToday, setSurahsReadToday] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const today = toLocalDateStr(now, settings.timezone);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const [
        estRes,
        qazaRes,
        adjRes,
        tahajjudRes,
        contentRes,
        tasbeehRes,
        duroodRes,
        habitsRes,
        habitLogsRes,
        surahRes,
      ] = await Promise.all([
        supabase.from('qaza_estimates').select('*'),
        supabase.from('qaza_completions').select('*'),
        supabase.from('qaza_adjustments').select('*'),
        supabase.from('tahajjud_records').select('*').eq('record_date', today).maybeSingle(),
        supabase.from('islamic_content').select('*').order('day_index'),
        supabase.from('tasbeeh_daily_totals').select('total').eq('total_date', today),
        supabase.from('durood_daily_totals').select('total').eq('total_date', today),
        supabase.from('habits').select('*').order('sort_order'),
        supabase.from('habit_logs').select('*').eq('log_date', today),
        supabase.from('surah_reading_history').select('surah_number').eq('read_date', today),
      ]);

      if (estRes.data) setQazaEstimates(estRes.data);
      if (qazaRes.data) setQazaCompletions(qazaRes.data);
      if (adjRes.data) setQazaAdjustments(adjRes.data);
      if (tahajjudRes.data) setTahajjud(tahajjudRes.data);
      if (contentRes.data && contentRes.data.length > 0) {
        const dayOfYear = Math.floor(
          (new Date().getTime() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000,
        );
        setContent(contentRes.data[dayOfYear % contentRes.data.length]);
      }
      if (tasbeehRes.data) setTasbeehToday(tasbeehRes.data.reduce((s, r) => s + r.total, 0));
      if (duroodRes.data) setDuroodToday(duroodRes.data.reduce((s, r) => s + r.total, 0));
      if (habitsRes.data) setHabits(habitsRes.data);
      if (habitLogsRes.data) setHabitLogs(habitLogsRes.data);
      if (surahRes.data) setSurahsReadToday(new Set(surahRes.data.map((r) => r.surah_number)).size);
      setLoading(false);
    })();
  }, [session, today]);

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

  if (loading || !settingsLoaded) return null;

  return (
    <div className="flex flex-col gap-[16px] lg:gap-[20px]">
      {/* Greeting & Today's Date */}
      <div className="animate-noor-enter flex flex-col gap-[12px] lg:flex-row lg:items-center lg:justify-between lg:gap-[20px]">
        <div className="flex flex-col gap-[5px] lg:gap-[6px]">
          <div className="hidden items-center gap-2.5 lg:flex">
            <span className="h-[2px] w-5 bg-[#8AA44C]" />
            <p className="text-[10px] font-semibold uppercase tracking-[1.6px] text-[#473C33]">
              YOUR PERSONAL WORSHIP JOURNAL
            </p>
          </div>
          <p className="text-[9px] font-semibold uppercase tracking-[1.3px] text-[#473C33] lg:hidden">
            {gregorianDate}
            {hijriDate ? `  /  ${hijriDate}` : ''}
          </p>
          <h1 className="font-fraunces text-[32px] font-bold leading-[38px] tracking-[-0.8px] text-[#473C33] lg:text-[51px] lg:leading-[56px] lg:tracking-[-1.2px]">
            Assalamu alaikum
          </h1>
          <p className="text-[12px] font-normal text-[#635447] lg:text-[14px]">
            A quieter, more intentional journey of remembrance.
          </p>
        </div>

        <div className="hidden shrink-0 items-center gap-[11px] border-l border-[#DDD0BA] pl-4 lg:flex">
          <img src="/assets/icons/calendar.svg" alt="" width={19} height={19} className="h-[19px] w-[19px]" />
          <div className="flex flex-col gap-[4px] leading-none">
            {hijriDate && <p className="text-[12px] font-semibold text-[#473C33]">{hijriDate}</p>}
            <p className="text-[11px] font-normal text-[#635447]">{gregorianDate}</p>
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
      <div className="flex items-center justify-between gap-[10px] border-b border-[#DDD0BA] pb-2">
        <h2 className="font-fraunces text-[20px] font-bold leading-[23px] tracking-[-0.5px] text-[#473C33] lg:text-[21px] lg:leading-[24px] lg:tracking-[-0.4px]">
          Your worship today
        </h2>
        <p className="hidden text-[12px] font-normal text-[#635447] lg:block">Progress is personal.</p>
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
            compactMobile
          />
          <WorshipStatCard
            iconSrc="/assets/icons/beads.svg"
            title="Tasbeeh"
            to="/tasbeeh"
            metric={`${tasbeehToday.toLocaleString()}`}
            subtitle="Counts recorded today"
            progress={Math.min(1, tasbeehToday / 100)}
            ctaLabel="Resume counting"
            ctaVariant="amber"
            insetTone="olive"
            iconBoxTone="olive"
            compactMobile
          />
          <WorshipStatCard
            iconSrc="/assets/icons/heart.svg"
            title="Durood"
            to="/durood"
            metric={`${duroodToday.toLocaleString()}`}
            subtitle="Salawat recorded today"
            progress={Math.min(1, duroodToday / 100)}
            ctaLabel="Open Durood"
            insetTone="warm"
            iconBoxTone="amber"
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
          />

          <Link
            to="/motivation"
            className="flex min-h-[195px] flex-col justify-between gap-[12px] rounded-[22px] border border-[#FDA769]/75 border-b-2 border-b-[#FDA769] bg-[#FFF6E7] px-[18px] py-[16px] shadow-[0_4px_14px_rgba(71,60,51,0.06)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#FDA769] hover:bg-[#FCF0DB] hover:shadow-[0_14px_30px_rgba(71,60,51,0.11)] hover:ring-1 hover:ring-[#FDA769]/35"
          >
            <div className="flex items-center gap-[8px]">
              <span className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-[10px] bg-[#F5E7CC]/85">
                <img src="/assets/icons/book.svg" alt="" width={15} height={15} className="h-[15px] w-[15px]" />
              </span>
              <span className="flex-1 text-[13px] font-semibold text-[#473C33]">
                A moment of remembrance
              </span>
              <img src="/assets/icons/save.svg" alt="" width={15} height={15} className="h-[15px] w-[15px]" />
            </div>

            {content ? (
              <div className="flex flex-col gap-[10px]">
                {content.arabic && (
                  <p
                    className="rounded-[12px] bg-[#F5E7CC]/70 px-3.5 py-2 text-right font-amiri text-[26px] leading-normal text-[#473C33]"
                    dir="auto"
                  >
                    {content.arabic}
                  </p>
                )}
                <p className="line-clamp-2 border-l-2 border-[#DDD0BA] pl-3 text-[12px] font-normal leading-relaxed text-[#473C33]">
                  “{content.translation}”
                </p>
                <p className="text-[9px] font-semibold uppercase tracking-[1.05px] text-[#473C33]">
                  {content.source}
                </p>
              </div>
            ) : (
              <p className="border-l-2 border-[#DDD0BA] pl-3 text-[12px] text-[#635447]">
                Open daily reminders for Quranic ayahs, verified hadith, and reflection prompts.
              </p>
            )}
          </Link>

          <WorshipStatCard
            iconSrc="/assets/icons/check.svg"
            title="Daily habits"
            to="/habits"
            metric={`${habitsDoneToday} / ${habits.length}`}
            subtitle="Habits completed today"
            progress={habits.length > 0 ? habitsDoneToday / habits.length : 0}
            ctaLabel="View checklist"
            insetTone="warm"
            iconBoxTone="amber"
          />
        </div>

        <div className="grid grid-cols-2 gap-[16px]">
          <WorshipStatCard
            iconSrc="/assets/icons/book.svg"
            title="Surah Al-Mulk & Al-Waqi'ah"
            to="/surahs"
            metric={`${surahsReadToday} / 2`}
            subtitle="Surahs read today"
            progress={surahsReadToday / 2}
            ctaLabel="Open Surahs"
            insetTone="warm"
            iconBoxTone="amber"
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

      {/* Mobile Layout (2x2 compact grid + Tahajjud row + Daily Quran reminder) */}
      <div className="flex flex-col gap-[17px] lg:hidden">
        <div className="grid grid-cols-2 gap-[9px]">
          <WorshipStatCard
            iconSrc="/assets/icons/qaza.svg"
            title="Qaza Salah"
            to="/qaza"
            metric={qazaSummary.remaining.toLocaleString()}
            subtitle="Estimated remaining"
            ctaLabel="View Qaza"
            compactMobile
          />
          <WorshipStatCard
            iconSrc="/assets/icons/beads.svg"
            title="Tasbeeh"
            to="/tasbeeh"
            metric={`${tasbeehToday.toLocaleString()}`}
            subtitle="Counts today"
            ctaLabel="Resume counting"
            compactMobile
          />
          <WorshipStatCard
            iconSrc="/assets/icons/heart.svg"
            title="Durood"
            to="/durood"
            metric={`${duroodToday.toLocaleString()}`}
            subtitle="Daily Salawat"
            ctaLabel="Open Durood"
            compactMobile
          />
          <WorshipStatCard
            iconSrc="/assets/icons/check.svg"
            title="Daily habits"
            to="/habits"
            metric={`${habitsDoneToday} / ${habits.length}`}
            subtitle="Completed today"
            ctaLabel="View checklist"
            compactMobile
          />
        </div>

        <Link
          to="/surahs"
          className="flex flex-col gap-[8px] rounded-[16px] border border-[#FDA769]/75 bg-[#FFFDFA] p-[16px] shadow-[0_4px_14px_rgba(71,60,51,0.06)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#FDA769] hover:bg-[#F5F1E8] hover:shadow-[0_10px_24px_rgba(71,60,51,0.10)]"
        >
          <div className="flex items-center gap-[10px]">
            <img src="/assets/icons/book.svg" alt="" width={19} height={19} className="h-[19px] w-[19px] shrink-0" />
            <span className="flex-1 text-[13px] font-semibold text-[#473C33]">
              Surah Al-Mulk &amp; Al-Waqi&apos;ah
            </span>
            <span className="text-[16px] font-medium text-[#473C33]">{surahsReadToday} / 2</span>
          </div>
          <p className="text-[12px] font-normal text-[#635447]">Read today &amp; manage daily reminders</p>
        </Link>

        <Link
          to="/tahajjud"
          className="flex flex-col gap-[8px] rounded-[16px] border border-[#FDA769]/75 bg-[#FFFDFA] p-[16px] shadow-[0_4px_14px_rgba(71,60,51,0.06)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#FDA769] hover:bg-[#F5F1E8] hover:shadow-[0_10px_24px_rgba(71,60,51,0.10)]"
        >
          <div className="flex items-center gap-[10px]">
            <img
              src="/assets/icons/mobile-crescent.svg"
              alt=""
              width={19}
              height={19}
              className="h-[19px] w-[19px] shrink-0"
            />
            <span className="flex-1 text-[13px] font-semibold text-[#473C33]">
              Tonight&apos;s Tahajjud
            </span>
            <span className="text-[16px] font-medium text-[#473C33]">
              {nightWindow ? formatPrayerTime(nightWindow.lastThirdTime) : '—'}
            </span>
          </div>
          <p className="text-[12px] font-normal text-[#635447]">
            {nightWindow
              ? `Last third begins · ends at Fajr, ${formatPrayerTime(nightWindow.endTime)}`
              : 'Add location in Settings for local night times'}
          </p>
        </Link>

        <Link
          to="/motivation"
          className="flex flex-col gap-[8px] rounded-[16px] border border-[#FDA769]/75 bg-[#FFF6E7] p-[16px] shadow-[0_4px_14px_rgba(71,60,51,0.06)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#FDA769] hover:bg-[#FCF0DB] hover:shadow-[0_10px_24px_rgba(71,60,51,0.10)]"
        >
          <p className="text-[9px] font-semibold uppercase tracking-[1.3px] text-[#473C33]">
            A MOMENT OF REMEMBRANCE
          </p>
          {content ? (
            <>
              {content.arabic && (
                <p className="font-amiri text-right text-[25px] leading-normal text-[#473C33]" dir="auto">
                  {content.arabic}
                </p>
              )}
              <p className="text-[12px] font-normal text-[#473C33]">“{content.translation}”</p>
              <p className="text-[9px] font-semibold uppercase tracking-[0.8px] text-[#473C33]">
                {content.source}
              </p>
            </>
          ) : (
            <p className="text-[12px] text-[#635447]">
              Open daily reminders for Quranic ayahs and verified hadith.
            </p>
          )}
        </Link>
      </div>

      {/* Dashboard Footer */}
      <div className="flex flex-wrap items-center justify-between gap-[12px] text-[#635447]">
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
