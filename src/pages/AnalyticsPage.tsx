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
    backgroundColor: '#1B1B1B',
    border: '1px solid #2A2A2A',
    borderRadius: '12px',
    color: '#F5F1E8',
  };

  return (
    <div>
      <PageHeader title="Analytics" subtitle="Your last 14 days of remembrance." />

      <SectionTitle>Tasbeeh & Durood — daily counts</SectionTitle>
      <Card className="mb-8">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={buckets} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid stroke="#2A2A2A" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#A7A29A', fontSize: 10 }} axisLine={{ stroke: '#2A2A2A' }} tickLine={false} />
            <YAxis tick={{ fill: '#A7A29A', fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(198,161,91,0.06)' }} />
            <Bar dataKey="tasbeeh" name="Tasbeeh" fill="#C6A15B" radius={[4, 4, 0, 0]} />
            <Bar dataKey="durood" name="Durood" fill="#5FA97F" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <SectionTitle>Qaza completions — last 14 days</SectionTitle>
      <Card className="mb-8">
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={qazaByPrayer} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid stroke="#2A2A2A" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="prayer" tick={{ fill: '#A7A29A', fontSize: 11 }} axisLine={{ stroke: '#2A2A2A' }} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ fill: '#A7A29A', fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(198,161,91,0.06)' }} />
            <Bar dataKey="completions" name="Completions" fill="#E2C98E" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <SectionTitle>Habit consistency — logged days</SectionTitle>
      <Card>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={habitConsistency} layout="vertical" margin={{ top: 8, right: 16, left: 40, bottom: 0 }}>
            <CartesianGrid stroke="#2A2A2A" strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fill: '#A7A29A', fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="name" width={110} tick={{ fill: '#A7A29A', fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(198,161,91,0.06)' }} />
            <Bar dataKey="days" name="Days logged" fill="#C6A15B" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
