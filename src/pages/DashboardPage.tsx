import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sun, Sunrise, Sunset, MoonStar, ArrowRight, Flame, CircleDot, HeartHandshake, BookOpen, Sparkles, Clock3 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import type { IslamicContent, QazaCompletion, TahajjudRecord } from '@/lib/types';
import {
  computePrayerTimesForLocalDate,
  formatPrayerTime,
  getPrayerState,
  type PrayerState,
  type PrayerTimes,
} from '@/lib/prayer';
import { shiftLocalDate, toLocalDateStr } from '@/lib/date';
import { usePrayerSettings } from '@/lib/usePrayerSettings';
import { formatLocationSummary } from '@/lib/validation';
import { Card, SectionTitle, ProgressRing } from '@/components/ui';

const PRAYER_ICONS = {
  fajr: Sunrise,
  dhuhr: Sun,
  asr: Sun,
  maghrib: Sunset,
  isha: MoonStar,
  sunrise: Sunrise,
};

export function DashboardPage() {
  const { session } = useAuth();
  const { settings, hasSavedLocation, loaded: settingsLoaded } = usePrayerSettings();
  const [now, setNow] = useState(new Date());
  const [qazaCompletions, setQazaCompletions] = useState<QazaCompletion[]>([]);
  const [tahajjud, setTahajjud] = useState<TahajjudRecord | null>(null);
  const [content, setContent] = useState<IslamicContent | null>(null);
  const [tasbeehToday, setTasbeehToday] = useState(0);
  const [duroodToday, setDuroodToday] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const today = toLocalDateStr(now, settings.timezone);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const [qazaRes, tahajjudRes, contentRes, tasbeehRes, duroodRes] = await Promise.all([
        supabase.from('qaza_completions').select('*'),
        supabase.from('tahajjud_records').select('*').eq('record_date', today).maybeSingle(),
        supabase.from('islamic_content').select('*').order('day_index'),
        supabase.from('tasbeeh_daily_totals').select('total').eq('total_date', today),
        supabase.from('durood_daily_totals').select('total').eq('total_date', today),
      ]);

      if (qazaRes.data) setQazaCompletions(qazaRes.data);
      if (tahajjudRes.data) setTahajjud(tahajjudRes.data);
      if (contentRes.data && contentRes.data.length > 0) {
        const dayOfYear = Math.floor(
          (new Date().getTime() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000,
        );
        setContent(contentRes.data[dayOfYear % contentRes.data.length]);
      }
      if (tasbeehRes.data) setTasbeehToday(tasbeehRes.data.reduce((s, r) => s + r.total, 0));
      if (duroodRes.data) setDuroodToday(duroodRes.data.reduce((s, r) => s + r.total, 0));
      setLoading(false);
    })();
  }, [session, today]);

  const prayerBundle: { times: PrayerTimes; state: PrayerState } | null = useMemo(() => {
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
    return { times: todayTimes, state };
  }, [now, today, settings, hasSavedLocation]);

  const times = prayerBundle?.times ?? null;
  const prayerState = prayerBundle?.state ?? null;

  const greeting = useMemo(() => {
    const h = Number(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: settings.timezone,
        hour: '2-digit',
        hourCycle: 'h23',
      }).format(now),
    );
    if (h < 5) return 'Peaceful night';
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }, [now, settings.timezone]);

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

  const quickLinks = [
    { to: '/tasbeeh', icon: CircleDot, label: 'Tasbeeh', value: `${tasbeehToday.toLocaleString()} today` },
    { to: '/durood', icon: HeartHandshake, label: 'Durood', value: `${duroodToday.toLocaleString()} today` },
    { to: '/tahajjud', icon: MoonStar, label: 'Tahajjud', value: tahajjud?.completed ? 'Completed today' : 'Tonight' },
    { to: '/surahs', icon: BookOpen, label: 'Surahs', value: 'Al-Mulk & Al-Waqi\'ah' },
  ];

  const currentMonth = today.slice(0, 7);
  const qazaThisMonth = qazaCompletions
    .filter((c) => c.completed_on.startsWith(currentMonth))
    .reduce((sum, c) => sum + (typeof c.count === 'number' && c.count > 0 ? c.count : 1), 0);

  if (loading || !settingsLoaded) return null;

  return (
    <div>
      {/* Greeting */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-noor-gold-light/80">{greeting}</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-noor-ink-primary sm:text-4xl">Assalamu alaykum</h1>
          <p className="mt-2 text-xs text-noor-ink-secondary">
            {hijriDate} <span className="mx-1 text-noor-gold/50">·</span> {now.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-noor-border bg-noor-card/70 px-3 py-2 text-xs text-noor-ink-secondary">
          <span className="h-1.5 w-1.5 rounded-full bg-noor-success shadow-[0_0_8px_#5FA97F]" />
          <span>Private space</span>
        </div>
      </div>

      {/* Current & next prayer hero */}
      {times && prayerState ? (
        <Card className="relative mb-8 overflow-hidden border-noor-gold/35 bg-gradient-to-br from-noor-card via-noor-card to-[#17130d] p-5 sm:p-6">
          <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-noor-gold/10 blur-3xl" />
          <div className="relative flex flex-col gap-7">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-noor-gold-light/80">
                  <Clock3 className="h-3.5 w-3.5" />{' '}
                  {prayerState.phase === 'prayer' ? 'Current prayer' : 'Prayer window'}
                </div>
                {prayerState.phase === 'prayer' && prayerState.current && prayerState.currentEndsAt ? (
                  <>
                    <div className="mt-3 flex items-center gap-3">
                      {(() => {
                        const Icon = PRAYER_ICONS[prayerState.current];
                        return <Icon className="h-8 w-8 text-noor-gold" />;
                      })()}
                      <div>
                        <p className="text-3xl font-extrabold capitalize tracking-tight text-noor-ink-primary">
                          Current prayer: {prayerState.current}
                        </p>
                        <p className="text-sm text-noor-gold-light">
                          Ends at {formatPrayerTime(prayerState.currentEndsAt)}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-noor-ink-secondary">
                      Ends in{' '}
                      <span className="font-semibold text-noor-ink-primary">
                        {Math.floor(prayerState.remainingMinutes / 60)}h {prayerState.remainingMinutes % 60}m
                      </span>
                    </p>
                  </>
                ) : (
                  <>
                    <div className="mt-3 flex items-center gap-3">
                      <Sunrise className="h-8 w-8 text-noor-gold" />
                      <div>
                        <p className="text-2xl font-extrabold tracking-tight text-noor-ink-primary sm:text-3xl">
                          No obligatory prayer now
                        </p>
                        <p className="text-sm text-noor-gold-light">
                          Next: <span className="capitalize">{prayerState.next}</span> at {formatPrayerTime(prayerState.nextStartsAt)}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-noor-ink-secondary">
                      <span className="capitalize">{prayerState.next}</span> in{' '}
                      <span className="font-semibold text-noor-ink-primary">
                        {Math.floor(prayerState.remainingMinutes / 60)}h {prayerState.remainingMinutes % 60}m
                      </span>
                    </p>
                  </>
                )}
                <p className="mt-2 text-xs text-noor-ink-secondary">
                  Next: <span className="capitalize font-medium text-noor-ink-primary">{prayerState.next}</span> at{' '}
                  {formatPrayerTime(prayerState.nextStartsAt)}
                </p>
                <p className="mt-1 text-xs text-noor-ink-secondary/80">
                  {formatLocationSummary(settings.latitude, settings.longitude, settings.timezone)}
                </p>
              </div>
              <Link to="/calendar" className="flex items-center gap-1.5 rounded-lg border border-noor-gold/25 px-3 py-2 text-xs font-semibold text-noor-gold-light transition-colors hover:border-noor-gold/60 hover:bg-noor-gold/10">
                View calendar <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-5 divide-x divide-noor-border/70 rounded-xl border border-noor-border/70 bg-black/15 py-3">
              {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((p) => {
                const Icon = PRAYER_ICONS[p];
                const isCurrent = prayerState.current === p;
                return (
                  <div key={p} className={`flex flex-col items-center gap-1 ${isCurrent ? 'text-noor-gold-light' : 'text-noor-ink-secondary'}`}>
                    <Icon className={`h-4 w-4 ${isCurrent ? 'text-noor-gold' : ''}`} />
                    <span className="text-[10px] capitalize">{p}</span>
                    <span className={`text-[11px] font-semibold ${isCurrent ? 'text-noor-ink-primary' : 'text-noor-ink-secondary'}`}>{formatPrayerTime(times[p])}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      ) : (
        <Card className="mb-8 border-noor-gold/35 bg-noor-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-noor-gold-light/80">
                <Clock3 className="h-3.5 w-3.5" /> Prayer times
              </div>
              <p className="mt-2 text-lg font-bold text-noor-ink-primary">Set your location in Settings</p>
              <p className="mt-1 text-sm text-noor-ink-secondary">
                Save valid latitude and longitude coordinates to view accurate prayer times for your location.
              </p>
            </div>
            <Link to="/settings" className="flex items-center gap-1.5 rounded-lg border border-noor-gold/25 px-3 py-2 text-xs font-semibold text-noor-gold-light transition-colors hover:border-noor-gold/60 hover:bg-noor-gold/10">
              Open Settings <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>
      )}

      {/* Quick links */}
      <SectionTitle>Worship today</SectionTitle>
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {quickLinks.map(({ to, icon: Icon, label, value }) => (
          <Link key={to} to={to}>
            <Card className="group relative h-full overflow-hidden">
              <div className="absolute -right-6 -top-6 h-16 w-16 rounded-full bg-noor-gold/10 blur-2xl transition-transform duration-300 group-hover:scale-150" />
              <div className="relative flex items-start justify-between gap-2">
                <Icon className="mb-4 h-5 w-5 text-noor-gold" />
                <ArrowRight className="h-3.5 w-3.5 text-noor-ink-secondary transition-transform group-hover:translate-x-0.5 group-hover:text-noor-gold" />
              </div>
              <p className="font-semibold text-noor-ink-primary">{label}</p>
              <p className="mt-1 text-xs text-noor-ink-secondary">{value}</p>
            </Card>
          </Link>
        ))}
      </div>

      {/* Qaza summary */}
      <SectionTitle
        action={
          <Link to="/qaza" className="flex items-center gap-1 text-xs font-medium text-noor-gold-light hover:text-noor-gold">
            Qaza <ArrowRight className="h-3 w-3" />
          </Link>
        }
      >
        Qaza progress
      </SectionTitle>
      <Card className="mb-8 flex items-center gap-6">
        <ProgressRing
          progress={Math.min(1, qazaThisMonth / 30)}
          size={76}
          stroke={6}
          label={<Flame className="h-5 w-5 text-noor-gold" />}
        />
        <div>
          <div className="flex items-center gap-2">
            <p className="text-2xl font-extrabold text-noor-gold-light">{qazaThisMonth}</p>
            <span className="text-xs text-noor-ink-secondary">this month</span>
          </div>
          <p className="text-sm text-noor-ink-secondary">Qaza prayers completed</p>
          <p className="mt-1 text-xs text-noor-ink-secondary/70">Keep going at your own pace.</p>
        </div>
      </Card>

      {/* Daily motivation */}
      {content && (
        <SectionTitle
          action={
            <Link to="/motivation" className="flex items-center gap-1 text-xs font-medium text-noor-gold-light hover:text-noor-gold">
              All reminders <ArrowRight className="h-3 w-3" />
            </Link>
          }
        >
          Today's reminder
        </SectionTitle>
      )}
      {content && (
        <Card className="border-noor-gold/20 bg-gradient-to-br from-noor-card to-[#15120e] text-center">
          <div className="mx-auto mb-4 flex h-9 w-9 items-center justify-center rounded-full border border-noor-gold/25 bg-noor-gold/10">
            <Sparkles className="h-4 w-4 text-noor-gold" />
          </div>
          {content.arabic && (
            <p className="mb-3 font-arabic text-xl leading-loose text-noor-gold-light" dir="rtl">
              {content.arabic}
            </p>
          )}
          <p className="mx-auto max-w-lg text-sm leading-relaxed text-noor-ink-primary">{content.translation}</p>
          <p className="mt-3 text-xs text-noor-ink-secondary">— {content.source}</p>
        </Card>
      )}
    </div>
  );
}
