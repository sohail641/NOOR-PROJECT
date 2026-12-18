import { useEffect, useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import type { Habit, HabitLog, QazaCompletion } from '@/lib/types';
import { PRAYER_LABELS } from '@/lib/types';
import { OBLIGATORY_PRAYERS } from '@/lib/prayer';
import { parseLocalDate, shiftLocalDate, toLocalDateStr } from '@/lib/date';
import { usePrayerSettings } from '@/lib/usePrayerSettings';
import { Card, PageHeader, SectionTitle, LoadingState } from '@/components/ui';

interface DayBucket { label: string; tasbeeh: number; durood: number }

export function AnalyticsPage() {
  const { session } = useAuth();
  const { settings } = usePrayerSettings();
  const [loading, setLoading] = useState(true);
  const [qaza, setQaza] = useState<QazaCompletion[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [buckets, setBuckets] = useState<DayBucket[]>([]);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const todayStr = toLocalDateStr(new Date(), settings.timezone);
      const sinceStr = shiftLocalDate(todayStr, -13);

      const [sessRes, qazaRes, habitsRes, logsRes] = await Promise.all([
        supabase
          .from('tasbeeh_daily_totals')
          .select('total_date, type_id, total')
          .gte('total_date', sinceStr),
        supabase.from('qaza_completions').select('*').gte('completed_on', sinceStr),
        supabase.from('habits').select('*'),
        supabase.from('habit_logs').select('*').gte('log_date', sinceStr),
      ]);

      // Fetch durood totals separately
      const duroodRes = await supabase
        .from('durood_daily_totals')
        .select('total_date, total')
        .gte('total_date', sinceStr);

      if (qazaRes.data) setQaza(qazaRes.data);
      if (habitsRes.data) setHabits(habitsRes.data);
      if (logsRes.data) setLogs(logsRes.data);

      // Combine tasbeeh + durood into daily buckets for the last 14 days
      const tasbeehByDate = new Map<string, number>();
      for (const row of sessRes.data ?? []) {
        tasbeehByDate.set(row.total_date, (tasbeehByDate.get(row.total_date) ?? 0) + row.total);
      }
      const duroodByDate = new Map<string, number>();
      for (const row of duroodRes.data ?? []) {
        duroodByDate.set(row.total_date, (duroodByDate.get(row.total_date) ?? 0) + row.total);
      }

      const chart: DayBucket[] = [];
      for (let i = 13; i >= 0; i--) {
        const key = shiftLocalDate(todayStr, -i);
        const d = parseLocalDate(key);
        chart.push({
          label: d.toLocaleDateString('en', { day: 'numeric', month: 'short' }),
          tasbeeh: tasbeehByDate.get(key) ?? 0,
          durood: duroodByDate.get(key) ?? 0,
        });
      }
      setBuckets(chart);
      setLoading(false);
    })();
  }, [session, settings.timezone]);

  const qazaByPrayer = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of qaza) {
      const qty = typeof c.count === 'number' && c.count > 0 ? c.count : 1;
      map.set(c.prayer, (map.get(c.prayer) ?? 0) + qty);
    }
    return OBLIGATORY_PRAYERS.map((p) => ({
      prayer: PRAYER_LABELS[p],
      completions: map.get(p) ?? 0,
    }));
  }, [qaza]);

  const habitConsistency = useMemo(() => {
    return habits.slice(0, 8).map((h) => {
      const relevant = logs.filter((l) => l.habit_id === h.id);
      return { name: h.name, days: relevant.length };
    });
  }, [habits, logs]);

  if (loading) return <LoadingState label="Preparing your analytics…" />;

  const tooltipStyle = {
    backgroundColor: '#FFFDFA',
    border: '1px solid #DDD0BA',
    borderRadius: '12px',
    color: '#473C33',
    boxShadow: '0 4px 12px rgba(71, 60, 51, 0.08)',
  };

  const totalQaza = qazaByPrayer.reduce((s, r) => s + r.completions, 0);
  const totalTasbeeh = buckets.reduce((s, b) => s + b.tasbeeh, 0);
  const totalDurood = buckets.reduce((s, b) => s + b.durood, 0);
  const totalHabitLogs = logs.length;

  return (
    <div className="space-y-8">
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-noor-ink-secondary">
          Insights / Worship Activity
        </p>
        <PageHeader
          title="Analytics"
          subtitle="Review your records over the last 14 days, without scores or comparisons."
        />
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-noor-ink-secondary">
            Qaza logged
          </p>
          <p className="mt-2 font-fraunces text-3xl font-bold text-noor-ink-primary">
            {totalQaza.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-noor-ink-secondary">Last 14 days</p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-noor-ink-secondary">
            Zikr counted
          </p>
          <p className="mt-2 font-fraunces text-3xl font-bold text-noor-olive-dark">
            {totalTasbeeh.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-noor-ink-secondary">Across sessions</p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-noor-ink-secondary">
            Durood counted
          </p>
          <p className="mt-2 font-fraunces text-3xl font-bold text-noor-ink-primary">
            {totalDurood.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-noor-ink-secondary">Saved Salawat</p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-noor-ink-secondary">
            Habit check-ins
          </p>
          <p className="mt-2 font-fraunces text-3xl font-bold text-noor-ink-primary">
            {totalHabitLogs.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-noor-ink-secondary">Completed check-ins</p>
        </Card>
      </div>

      <div>
        <SectionTitle>Tasbeeh & Durood — daily counts</SectionTitle>
        <Card className="p-5">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={buckets} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="#E9DFCE" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#635447', fontSize: 11 }} axisLine={{ stroke: '#DDD0BA' }} tickLine={false} />
              <YAxis tick={{ fill: '#635447', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(171, 194, 112, 0.14)' }} />
              <Bar dataKey="tasbeeh" name="Tasbeeh" fill="#506324" radius={[6, 6, 0, 0]} />
              <Bar dataKey="durood" name="Durood" fill="#FEC868" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <SectionTitle>Qaza completions — last 14 days</SectionTitle>
          <Card className="p-5">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={qazaByPrayer} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#E9DFCE" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="prayer" tick={{ fill: '#635447', fontSize: 11 }} axisLine={{ stroke: '#DDD0BA' }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#635447', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(171, 194, 112, 0.14)' }} />
                <Bar dataKey="completions" name="Completions" fill="#8AA44C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>

        <div>
          <SectionTitle>Habit consistency — logged days</SectionTitle>
          <Card className="p-5">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={habitConsistency} layout="vertical" margin={{ top: 8, right: 16, left: 40, bottom: 0 }}>
                <CartesianGrid stroke="#E9DFCE" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: '#635447', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fill: '#635447', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(171, 194, 112, 0.14)' }} />
                <Bar dataKey="days" name="Days logged" fill="#506324" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      </div>
    </div>
  );
}
