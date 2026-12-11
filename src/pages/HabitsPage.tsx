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
import { Button, Card, PageHeader, Modal, Input, SectionTitle, EmptyState, ProgressRing } from '@/components/ui';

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
    <div>
      <PageHeader
        title="Islamic Habits"
        subtitle="Consistency, not perfection."
        action={<Button size="sm" onClick={() => setShowAdd(true)}><Plus className="h-4 w-4" /> New habit</Button>}
      />

      <Card className="mb-8 flex items-center gap-6">
        <ProgressRing
          progress={habits.length ? doneToday / habits.length : 0}
          size={90}
          stroke={7}
          label={<span className="text-lg font-bold text-noor-gold-light">{habits.length ? Math.round((doneToday / habits.length) * 100) : 0}%</span>}
        />
        <div>
          <p className="font-bold text-noor-ink-primary">
            {doneToday} of {habits.length} complete today
          </p>
          <p className="mt-1 text-sm text-noor-ink-secondary">Small steady steps are the most beloved deeds.</p>
        </div>
      </Card>

      <SectionTitle>Daily checklist</SectionTitle>
      {habits.length === 0 ? (
        <EmptyState title="No habits yet" subtitle="Add your first habit to begin tracking." />
      ) : (
        <div className="space-y-2">
          {habits.map((h) => {
            const log = logs.find((l) => l.habit_id === h.id && l.log_date === today);
            const done = isCompleted(h, log);
            const streak = currentStreak(h, logs, today);
            const week = weeklyProgress(h, logs, weekDates);
            return (
              <Card key={h.id} className="flex items-center justify-between py-3.5">
                <button onClick={() => toggle(h)} className="flex flex-1 items-center gap-3 text-left">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-all ${
                      done
                        ? 'border-noor-gold bg-noor-gold text-noor-background'
                        : 'border-noor-border hover:border-noor-gold/50'
                    }`}
                  >
                    {done && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    )}
                  </span>
                  <div>
                    <p className={`text-sm font-medium ${done ? 'text-noor-gold-light' : 'text-noor-ink-primary'}`}>
                      {h.name}
                    </p>
                    <p className="text-xs text-noor-ink-secondary">
                      {h.schedule === 'weekly' ? `Weekly target: ${h.weekly_target}` : 'Daily'}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-3">
                  {streak > 0 && (
                    <span className="flex items-center gap-1 text-xs font-semibold text-noor-gold">
                      <Flame className="h-3.5 w-3.5" /> {streak}
                    </span>
                  )}
                  <span className="hidden text-xs text-noor-ink-secondary sm:inline">
                    {Math.round(week * 100)}% wk
                  </span>
                  <button
                    onClick={() => removeHabit(h.id)}
                    className="text-noor-ink-secondary/40 transition-colors hover:text-noor-error"
                    aria-label="Remove habit"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="New habit">
        <div className="space-y-4">
          <Input label="Habit name" value={newName} onChange={setNewName} placeholder="e.g. Read one page of Quran" />
          <div className="flex gap-2">
            {(['daily', 'weekly'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSchedule(s)}
                className={`flex-1 rounded-xl border px-4 py-2.5 text-sm font-medium capitalize transition-colors ${
                  schedule === s
                    ? 'border-noor-gold/60 bg-noor-gold/10 text-noor-gold-light'
                    : 'border-noor-border text-noor-ink-secondary'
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
