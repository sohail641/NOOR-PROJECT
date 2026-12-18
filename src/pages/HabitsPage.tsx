import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Flame, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { handleSupabaseError } from '@/lib/errors';
import { useAuth } from '@/lib/auth';
import type { Habit, HabitLog } from '@/lib/types';
import { isCompleted, currentStreak, weeklyProgress } from '@/lib/habits';
import { parseLocalDate, shiftLocalDate, toLocalDateStr } from '@/lib/date';
import { usePrayerSettings } from '@/lib/usePrayerSettings';
import { Button, Card, PageHeader, Modal, Input, EmptyState, ProgressRing } from '@/components/ui';

const DEFAULT_HABITS = [
  { name: 'Five daily Salah', icon: 'moon', schedule: 'daily' as const, daily_target: 1 },
  { name: 'Quran reading', icon: 'book', schedule: 'daily' as const, daily_target: 1 },
  { name: 'Morning Azkar', icon: 'sun', schedule: 'daily' as const, daily_target: 1 },
  { name: 'Evening Azkar', icon: 'sunset', schedule: 'daily' as const, daily_target: 1 },
  { name: 'Daily Durood', icon: 'heart', schedule: 'daily' as const, daily_target: 1 },
  { name: 'Istighfar', icon: 'sparkles', schedule: 'daily' as const, daily_target: 1 },
  { name: 'Tahajjud', icon: 'moonstar', schedule: 'daily' as const, daily_target: 1 },
  { name: 'Islamic learning', icon: 'graduation', schedule: 'weekly' as const, daily_target: 1, weekly_target: 3 },
  { name: 'Gratitude', icon: 'smile', schedule: 'daily' as const, daily_target: 1 },
];

export function HabitsPage() {
  const { session } = useAuth();
  const { settings } = usePrayerSettings();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [schedule, setSchedule] = useState<'daily' | 'weekly'>('daily');

  const today = toLocalDateStr(new Date(), settings.timezone);
  const weekStartStr = useMemo(
    () => shiftLocalDate(today, -parseLocalDate(today).getDay()),
    [today],
  );

  useEffect(() => {
    if (!session) return;
    (async () => {
      const [habitsRes, logsRes] = await Promise.all([
        supabase.from('habits').select('*').order('sort_order'),
        supabase.from('habit_logs').select('*').gte('log_date', weekStartStr),
      ]);
      if (habitsRes.data && habitsRes.data.length === 0) {
        await seedDefaults();
      } else if (habitsRes.data) {
        setHabits(habitsRes.data);
      }
      if (logsRes.data) setLogs(logsRes.data);
      setLoading(false);
    })();
  }, [session, weekStartStr]);

  async function seedDefaults() {
    const { data, error } = await supabase
      .from('habits')
      .insert(DEFAULT_HABITS.map((h, i) => ({ ...h, sort_order: i })))
      .select();
    if (error) {
      toast.error(handleSupabaseError(error, 'set up default habits'));
      setLoading(false);
      return;
    }
    setHabits(data ?? []);
  }

  const weekDates = useMemo(() => {
    const startStr = shiftLocalDate(today, -parseLocalDate(today).getDay());
    return Array.from({ length: 7 }, (_, i) => shiftLocalDate(startStr, i));
  }, [today]);

  async function toggle(habit: Habit) {
    const existing = logs.find((l) => l.habit_id === habit.id && l.log_date === today);
    if (existing) {
      const { error } = await supabase.from('habit_logs').delete().eq('id', existing.id);
      if (error) return toast.error(handleSupabaseError(error, 'update habit'));
      setLogs((prev) => prev.filter((l) => l.id !== existing.id));
    } else {
      const { data, error } = await supabase
        .from('habit_logs')
        .insert({ habit_id: habit.id, log_date: today, value: habit.daily_target })
        .select()
        .single();
      if (error || !data) return toast.error(handleSupabaseError(error, 'update habit'));
      setLogs((prev) => [...prev, data]);
    }
  }

  async function addHabit() {
    if (!newName.trim()) return;
    const { data, error } = await supabase
      .from('habits')
      .insert({
        name: newName.trim(),
        schedule,
        daily_target: 1,
        weekly_target: schedule === 'weekly' ? 3 : null,
        icon: 'star',
        sort_order: 50,
      })
      .select()
      .single();
    if (error || !data) return toast.error(handleSupabaseError(error, 'create habit'));
    setHabits((prev) => [...prev, data]);
    setShowAdd(false);
    setNewName('');
    toast.success('Habit added');
  }

  async function removeHabit(id: string) {
    const { error } = await supabase.from('habits').delete().eq('id', id);
    if (error) return toast.error(handleSupabaseError(error, 'remove habit'));
    setHabits((prev) => prev.filter((h) => h.id !== id));
    toast.success('Habit removed');
  }

  const doneToday = habits.filter((h) => {
    const log = logs.find((l) => l.habit_id === h.id && l.log_date === today);
    return isCompleted(h, log);
  }).length;

  if (loading) return null;

  return (
    <div className="space-y-8">
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-noor-ink-secondary">
          Worship / Personal Routines
        </p>
        <PageHeader
          title="Habit tracker"
          subtitle="Build routines gently, one check-in at a time."
          action={<Button size="sm" onClick={() => setShowAdd(true)}><Plus className="h-4 w-4" /> New habit</Button>}
        />
      </div>

      {/* This week strip */}
      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-fraunces text-lg font-semibold text-noor-ink-primary">This week</h2>
          <span className="text-xs text-noor-ink-secondary">
            {parseLocalDate(weekDates[0]).toLocaleDateString('en', { day: 'numeric', month: 'short' })} –{' '}
            {parseLocalDate(weekDates[6]).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {weekDates.map((d) => {
            const parsed = parseLocalDate(d);
            const isToday = d === today;
            return (
              <div
                key={d}
                className={`rounded-xl border px-2 py-2.5 text-center transition-colors ${
                  isToday
                    ? 'border-noor-olive bg-noor-olive-soft text-noor-ink-primary'
                    : 'border-noor-border bg-noor-surface/70 text-noor-ink-secondary'
                }`}
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider">
                  {parsed.toLocaleDateString('en', { weekday: 'short' })}
                </p>
                <p className="mt-1 font-fraunces text-base font-bold text-noor-ink-primary">
                  {parsed.getDate()}
                </p>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Daily checklist */}
        <Card className="p-5 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-fraunces text-lg font-semibold text-noor-ink-primary">Daily checklist</h2>
            <span className="rounded-lg bg-noor-surface px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-noor-ink-secondary">
              {doneToday} of {habits.length}
            </span>
          </div>

          {habits.length === 0 ? (
            <EmptyState title="No habits yet" subtitle="Add your first habit to begin tracking." />
          ) : (
            <div className="divide-y divide-noor-border/70">
              {habits.map((h) => {
                const log = logs.find((l) => l.habit_id === h.id && l.log_date === today);
                const done = isCompleted(h, log);
                const streak = currentStreak(h, logs, today);
                const week = weeklyProgress(h, logs, weekDates);
                return (
                  <div key={h.id} className="flex items-center justify-between py-3.5 first:pt-1 last:pb-1">
                    <button
                      type="button"
                      onClick={() => toggle(h)}
                      className="group/chk flex flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-active/chk:scale-90 ${
                          done
                            ? 'border-noor-olive-dark bg-noor-olive text-noor-ink-primary shadow-sm'
                            : 'border-noor-border bg-noor-card group-hover/chk:border-noor-olive-dark group-hover/chk:bg-noor-olive-soft/40'
                        }`}
                      >
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          className={`transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            done ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                          }`}
                        >
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                      </span>
                      <div>
                        <p className={`text-sm font-semibold ${done ? 'text-noor-olive-dark' : 'text-noor-ink-primary'}`}>
                          {h.name}
                        </p>
                        <p className="text-xs text-noor-ink-secondary">
                          {h.schedule === 'weekly' ? `Weekly target: ${h.weekly_target}` : 'Daily'}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-3">
                      {streak > 0 && (
                        <span className="flex items-center gap-1 text-xs font-semibold text-noor-olive-dark">
                          <Flame className="h-3.5 w-3.5" /> {streak}
                        </span>
                      )}
                      <span className="hidden text-xs text-noor-ink-secondary sm:inline">
                        {Math.round(week * 100)}% wk
                      </span>
                      <button
                        onClick={() => removeHabit(h.id)}
                        className="text-noor-ink-secondary/50 transition-colors hover:text-noor-error"
                        aria-label="Remove habit"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Right column summary */}
        <div className="space-y-4 lg:col-span-4">
          <Card className="p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-noor-ink-secondary">
              Today&apos;s check-ins
            </p>
            <div className="mt-4 flex items-center gap-4">
              <ProgressRing
                progress={habits.length ? doneToday / habits.length : 0}
                size={84}
                stroke={7}
                label={
                  <span className="font-fraunces text-base font-bold text-noor-ink-primary">
                    {habits.length ? Math.round((doneToday / habits.length) * 100) : 0}%
                  </span>
                }
              />
              <div>
                <p className="font-fraunces text-3xl font-bold text-noor-ink-primary">
                  {doneToday} / {habits.length}
                </p>
                <p className="mt-1 text-xs text-noor-ink-secondary">
                  There&apos;s no need to do everything at once.
                </p>
              </div>
            </div>
          </Card>

          <Card className="border-noor-border bg-noor-surface p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-noor-ink-secondary">
              At your pace
            </p>
            <h3 className="mt-2 font-fraunces text-lg font-semibold text-noor-ink-primary">
              Consistency over intensity
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-noor-ink-secondary">
              Small steady steps are the most beloved deeds. Check in gently each day.
            </p>
          </Card>
        </div>
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="New habit">
        <div className="space-y-4">
          <Input label="Habit name" value={newName} onChange={setNewName} placeholder="e.g. Read one page of Quran" />
          <div className="flex gap-2">
            {(['daily', 'weekly'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSchedule(s)}
                className={`flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold capitalize transition-colors ${
                  schedule === s
                    ? 'border-noor-olive bg-noor-olive-soft text-noor-ink-primary'
                    : 'border-noor-border bg-noor-surface text-noor-ink-secondary'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <Button fullWidth onClick={addHabit} disabled={!newName.trim()}>Add habit</Button>
        </div>
      </Modal>
    </div>
  );
}
