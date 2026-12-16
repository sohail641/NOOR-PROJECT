import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { MoonStar, Clock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { handleSupabaseError } from '@/lib/errors';
import { useAuth } from '@/lib/auth';
import type { TahajjudRecord, TahajjudReminder } from '@/lib/types';
import {
  computePrayerTimesForLocalDate,
  formatPrayerTime,
  getNightWindow,
} from '@/lib/prayer';
import { parseLocalDate, shiftLocalDate, toLocalDateStr } from '@/lib/date';
import { usePrayerSettings } from '@/lib/usePrayerSettings';
import { Button, Card, PageHeader, SectionTitle, Badge, EmptyState } from '@/components/ui';

export function TahajjudPage() {
  const { session } = useAuth();
  const { settings } = usePrayerSettings();
  const [records, setRecords] = useState<TahajjudRecord[]>([]);
  const [reminder, setReminder] = useState<TahajjudReminder | null>(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const [recRes, remRes] = await Promise.all([
        supabase.from('tahajjud_records').select('*').order('record_date', { ascending: false }).limit(60),
        supabase.from('tahajjud_reminders').select('*').maybeSingle(),
      ]);
      if (recRes.data) setRecords(recRes.data);
      setReminder(remRes.data ?? null);
      setLoading(false);
    })();
  }, [session]);

  const today = toLocalDateStr(now, settings.timezone);
  const todayRecord = records.find((r) => r.record_date === today) ?? null;

  const night = useMemo(() => {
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
    return getNightWindow(now, yesterdayTimes, todayTimes, tomorrowTimes, {
      timeZone: settings.timezone,
    });
  }, [now, today, settings]);

  async function upsertRecord(patch: Partial<TahajjudRecord>) {
    const payload = {
      record_date: today,
      ...patch,
    };
    const { data, error } = await supabase
      .from('tahajjud_records')
      .upsert(payload, { onConflict: 'user_id,record_date' })
      .select()
      .single();
    if (error || !data) {
      toast.error(handleSupabaseError(error, 'save Tahajjud record'));
      return;
    }
    setRecords((prev) => [data, ...prev.filter((r) => r.record_date !== today)]);
  }

  async function saveReminder(patch: Partial<TahajjudReminder>) {
    const next = { ...(reminder ?? { enabled: false, mode: 'last_third' as const, custom_time: null }), ...patch };
    const { data, error } = await supabase
      .from('tahajjud_reminders')
      .upsert(next, { onConflict: 'user_id' })
      .select()
      .single();
    if (error || !data) {
      toast.error(handleSupabaseError(error, 'save reminder settings'));
      return;
    }
    setReminder(data);
  }

  const completedThisMonth = records.filter(
    (r) => r.completed && r.record_date.startsWith(today.slice(0, 7)),
  ).length;

  if (loading) return null;

  return (
    <div>
      <PageHeader title="Tahajjud" subtitle="The night prayer — a private appointment." />

      {/* Night timeline */}
      <Card className="mb-8 overflow-hidden">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MoonStar className="h-5 w-5 text-noor-gold" />
            <h2 className="font-bold text-noor-ink-primary">Tonight's window</h2>
          </div>
          {night.isInsideWindow && (
            <Badge tone="gold">Active now</Badge>
          )}
        </div>
        {(() => {
          const span = night.end - night.start;
          const clampPct = (val: number) =>
            Math.min(100, Math.max(0, span > 0 ? ((val - night.start) / span) * 100 : 0));
          const markers = [
            { label: 'Maghrib', pct: clampPct(night.start), formatted: formatPrayerTime(night.startTime) },
            { label: 'Midnight', pct: clampPct(night.midnight), formatted: formatPrayerTime(night.midnightTime) },
            { label: 'Last third', pct: clampPct(night.lastThirdStart), formatted: formatPrayerTime(night.lastThirdTime) },
            { label: 'Fajr', pct: clampPct(night.end), formatted: formatPrayerTime(night.endTime) },
          ];
          const progressPct = Math.min(100, Math.max(0, night.progress * 100));

          return (
            <div className="mt-4">
              {/* Track + progress bar + dots */}
              <div className="relative flex h-5 items-center px-1.5">
                <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-noor-border">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-noor-gold-dark via-noor-gold to-noor-gold-light transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                {markers.map((m) => (
                  <div
                    key={m.label}
                    className="pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-noor-gold bg-noor-background"
                    style={{ left: `${m.pct}%` }}
                  />
                ))}
                {night.isInsideWindow && (
                  <div
                    title="Now"
                    className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-noor-ink-primary bg-noor-gold-light shadow-[0_0_8px_rgba(212,175,55,0.85)]"
                    style={{ left: `${progressPct}%` }}
                  />
                )}
              </div>

              {/* Labels below the track — 2x2 on mobile (360px), 4-across on sm+ */}
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {markers.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-lg border border-noor-border/60 bg-noor-background/40 px-3 py-2"
                  >
                    <p className="text-[11px] text-noor-ink-secondary">{m.label}</p>
                    <p className="mt-0.5 text-xs font-semibold text-noor-gold-light">{m.formatted}</p>
                  </div>
                ))}
              </div>
              {night.isInsideWindow && (
                <p className="mt-3 text-xs text-noor-ink-secondary">
                  Now is inside tonight&apos;s window ({Math.round(progressPct)}% elapsed)
                </p>
              )}
            </div>
          );
        })()}
      </Card>

      {/* Today */}
      <SectionTitle>Today</SectionTitle>
      <Card className="mb-8">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant={todayRecord?.woke_up ? 'gold' : 'outline'}
            onClick={() => upsertRecord({ woke_up: !todayRecord?.woke_up })}
          >
            <Clock className="h-4 w-4" />
            {todayRecord?.woke_up ? 'Woke up' : 'Mark woke up'}
          </Button>
          <Button
            variant={todayRecord?.completed ? 'gold' : 'outline'}
            onClick={() => upsertRecord({ completed: !todayRecord?.completed })}
          >
            <MoonStar className="h-4 w-4" />
            {todayRecord?.completed ? 'Prayed Tahajjud' : 'Mark completed'}
          </Button>
          {todayRecord?.completed && <Badge tone="gold">Completed today</Badge>}
        </div>
        <div className="mt-4">
          <textarea
            placeholder="Personal notes (optional)…"
            value={todayRecord?.notes ?? ''}
            onChange={(e) => {
              const notes = e.target.value;
              setRecords((prev) =>
                prev.map((r) => (r.record_date === today ? { ...r, notes } : r)),
              );
            }}
            onBlur={(e) => upsertRecord({ notes: e.target.value })}
            rows={2}
            className="w-full rounded-xl border border-noor-border bg-noor-background px-4 py-2.5 text-sm text-noor-ink-primary placeholder:text-noor-ink-secondary/50 focus:border-noor-gold/60 focus:outline-none"
          />
        </div>
      </Card>

      {/* Reminder settings */}
      <SectionTitle>Reminder preference</SectionTitle>
      <Card className="mb-8">
        <div className="space-y-4">
          <label className="flex items-center justify-between">
            <span className="text-sm font-medium text-noor-ink-primary">Enable reminder</span>
            <button
              onClick={() => saveReminder({ enabled: !reminder?.enabled })}
              className={`relative h-6 w-11 rounded-full transition-colors ${reminder?.enabled ? 'bg-noor-gold' : 'bg-noor-border'}`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-noor-background transition-transform ${
                  reminder?.enabled ? 'translate-x-[22px]' : 'translate-x-0.5'
                }`}
              />
            </button>
          </label>
          <div className="flex flex-wrap gap-2">
            {(['last_third', 'midnight', 'custom'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => saveReminder({ mode })}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  reminder?.mode === mode
                    ? 'border-noor-gold/60 bg-noor-gold/10 text-noor-gold-light'
                    : 'border-noor-border text-noor-ink-secondary hover:border-noor-gold/40'
                }`}
              >
                {mode === 'last_third' ? 'Last third of night' : mode === 'midnight' ? 'Midnight' : 'Custom time'}
              </button>
            ))}
          </div>
          {reminder?.mode === 'custom' && (
            <input
              type="time"
              value={reminder.custom_time ?? '03:00'}
              onChange={(e) => saveReminder({ custom_time: e.target.value })}
              className="rounded-xl border border-noor-border bg-noor-background px-4 py-2.5 text-noor-ink-primary focus:border-noor-gold/60 focus:outline-none"
            />
          )}
        </div>
      </Card>

      {/* History */}
      <SectionTitle>This month</SectionTitle>
      {records.length === 0 ? (
        <EmptyState title="No Tahajjud records yet" subtitle="Mark your first night above." />
      ) : (
        <div className="space-y-2">
          {records
            .filter((r) => r.record_date.startsWith(today.slice(0, 7)))
            .map((r) => (
              <Card key={r.id} className="flex items-center justify-between py-3">
                <span className="text-sm text-noor-ink-primary">
                  {parseLocalDate(r.record_date).toLocaleDateString('en', { day: 'numeric', month: 'long' })}
                </span>
                <div className="flex gap-2">
                  {r.woke_up && <Badge tone="neutral">Woke up</Badge>}
                  {r.completed ? <Badge tone="gold">Prayed</Badge> : <Badge tone="neutral">—</Badge>}
                </div>
              </Card>
            ))}
          <p className="pt-2 text-center text-xs text-noor-ink-secondary">
            {completedThisMonth} nights completed this month
          </p>
        </div>
      )}
    </div>
  );
}
