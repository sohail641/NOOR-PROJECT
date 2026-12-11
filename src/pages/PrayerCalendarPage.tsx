import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { handleSupabaseError } from '@/lib/errors';
import { useAuth } from '@/lib/auth';
import type { PrayerName, PrayerStatus } from '@/lib/types';
import { PRAYER_LABELS, STATUS_LABELS } from '@/lib/types';
import { OBLIGATORY_PRAYERS } from '@/lib/prayer';
import { monthDateRange, parseLocalDate, toLocalDateStr } from '@/lib/date';
import { usePrayerSettings } from '@/lib/usePrayerSettings';
import { Card, PageHeader, Badge } from '@/components/ui';

const STATUS_TONE: Record<PrayerStatus, 'neutral' | 'gold' | 'success' | 'error' | 'warning'> = {
  on_time: 'success',
  qaza_completed: 'gold',
  missed: 'error',
  not_applicable: 'neutral',
  not_recorded: 'neutral',
};

const STATUS_DOT: Record<PrayerStatus, string> = {
  on_time: 'bg-noor-success',
  qaza_completed: 'bg-noor-gold',
  missed: 'bg-noor-error',
  not_applicable: 'bg-noor-ink-secondary/30',
  not_recorded: 'bg-noor-border',
};

export function PrayerCalendarPage() {
  const { session } = useAuth();
  const { settings } = usePrayerSettings();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [occurrences, setOccurrences] = useState<Record<string, PrayerStatus>>({});
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const year = cursor.year;
  const month = cursor.month;
  const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`;

  const { start: monthStart, end: monthEnd } = useMemo(
    () => monthDateRange(year, month),
    [year, month],
  );

  useEffect(() => {
    if (!session) return;
    setLoading(true);
    supabase
      .from('prayer_occurrences')
      .select('*')
      .gte('prayer_date', monthStart)
      .lte('prayer_date', monthEnd)
      .then(({ data }) => {
        const map: Record<string, PrayerStatus> = {};
        for (const row of data ?? []) {
          map[`${row.prayer_date}|${row.prayer}`] = row.status;
        }
        setOccurrences(map);
        setLoading(false);
      });
  }, [session, monthStart, monthEnd]);

  const days = useMemo(() => {
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startWeekday = first.getDay();
    const cells: (string | null)[] = Array(startWeekday).fill(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(`${monthStr}-${String(d).padStart(2, '0')}`);
    }
    return cells;
  }, [year, month, monthStr]);

  async function setStatus(date: string, prayer: PrayerName, status: PrayerStatus) {
    const { error } = await supabase.from('prayer_occurrences').upsert(
      {
        prayer_date: date,
        prayer,
        status,
        completed_at: status === 'on_time' || status === 'qaza_completed' ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,prayer_date,prayer' },
    );
    if (error) toast.error(handleSupabaseError(error, 'save status'));
    else {
      setOccurrences((prev) => ({ ...prev, [`${date}|${prayer}`]: status }));
      toast.success(`${PRAYER_LABELS[prayer]} — ${STATUS_LABELS[status]}`);
    }
  }

  const monthName = new Date(year, month, 1).toLocaleString('en', { month: 'long', year: 'numeric' });
  const todayStr = toLocalDateStr(new Date(), settings.timezone);

  return (
    <div>
      <PageHeader title="Daily Prayer Calendar" subtitle="Mark each prayer's status. Your record stays private." />

      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={() => setCursor(({ year: y, month: m }) => (m === 0 ? { year: y - 1, month: 11 } : { year: y, month: m - 1 }))}
          className="rounded-lg border border-noor-border p-2 text-noor-ink-secondary transition-colors hover:border-noor-gold/40 hover:text-noor-gold-light"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <h2 className="text-lg font-bold text-noor-ink-primary">{monthName}</h2>
        <button
          onClick={() => setCursor(({ year: y, month: m }) => (m === 11 ? { year: y + 1, month: 0 } : { year: y, month: m + 1 }))}
          className="rounded-lg border border-noor-border p-2 text-noor-ink-secondary transition-colors hover:border-noor-gold/40 hover:text-noor-gold-light"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-noor-ink-secondary">Loading…</p>
      ) : (
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
            <div key={d} className="pb-1 text-center text-[10px] font-semibold uppercase tracking-wide text-noor-ink-secondary">
              {d}
            </div>
          ))}
          {days.map((date, i) => {
            if (!date) return <div key={`empty-${i}`} />;
            const dayNum = Number(date.slice(-2));
            const statuses = OBLIGATORY_PRAYERS.map((p) => occurrences[`${date}|${p}`] ?? 'not_recorded');
            const isToday = date === todayStr;
            return (
              <button
                key={date}
                onClick={() => setSelectedDate(date)}
                className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-all sm:p-2.5 ${
                  selectedDate === date
                    ? 'border-noor-gold/70 bg-noor-gold/10'
                    : isToday
                      ? 'border-noor-gold/40 bg-noor-card'
                      : 'border-noor-border bg-noor-card hover:border-noor-gold/30'
                }`}
              >
                <span className={`text-xs font-semibold ${isToday ? 'text-noor-gold-light' : 'text-noor-ink-primary'}`}>
                  {dayNum}
                </span>
                <div className="flex gap-0.5">
                  {statuses.map((s, j) => (
                    <span key={j} className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[s]}`} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Day detail */}
      {selectedDate && (
        <Card className="mt-6 border-noor-gold/30">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-bold text-noor-ink-primary">
              {parseLocalDate(selectedDate).toLocaleDateString('en', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </h3>
            <button onClick={() => setSelectedDate(null)} className="text-xs text-noor-ink-secondary hover:text-noor-ink-primary">
              Close
            </button>
          </div>
          <div className="space-y-3">
            {OBLIGATORY_PRAYERS.map((p) => {
              const status = occurrences[`${selectedDate}|${p}`] ?? 'not_recorded';
              return (
                <div key={p} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-16 text-sm font-medium text-noor-ink-primary">{PRAYER_LABELS[p]}</span>
                    <Badge tone={STATUS_TONE[status]}>{STATUS_LABELS[status]}</Badge>
                  </div>
                  <select
                    value={status}
                    onChange={(e) => setStatus(selectedDate, p, e.target.value as PrayerStatus)}
                    className="rounded-lg border border-noor-border bg-noor-background px-3 py-1.5 text-xs text-noor-ink-primary focus:border-noor-gold/60 focus:outline-none"
                  >
                    {(Object.keys(STATUS_LABELS) as PrayerStatus[]).map((s) => (
                      <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <div className="mt-6 flex flex-wrap gap-4 text-xs text-noor-ink-secondary">
        {(['on_time', 'qaza_completed', 'missed'] as PrayerStatus[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${STATUS_DOT[s]}`} />
            {STATUS_LABELS[s]}
          </span>
        ))}
      </div>
    </div>
  );
}
