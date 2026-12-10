/** Habit engine — consistency and streak calculations. */

export interface HabitLike {
  id: string;
  schedule: 'daily' | 'weekly';
  weekly_target?: number | null;
}

export interface LogLike {
  habit_id: string;
  log_date: string; // YYYY-MM-DD
  value: number;
}

export function isCompleted(habit: HabitLike, log: LogLike | undefined): boolean {
  if (!log) return false;
  if (habit.schedule === 'weekly') {
    return (habit.weekly_target ?? 1) <= 0 ? log.value > 0 : log.value >= (habit.weekly_target ?? 1);
  }
  return log.value >= 1;
}

export function weeklyProgress(habit: HabitLike, logs: LogLike[], weekDates: string[]): number {
  const relevant = logs.filter(
    (l) => l.habit_id === habit.id && weekDates.includes(l.log_date),
  );
  const sum = relevant.reduce((s, l) => s + l.value, 0);
  if (habit.schedule === 'weekly') {
    const target = habit.weekly_target ?? 1;
    return target === 0 ? 0 : Math.min(1, sum / target);
  }
  const days = weekDates.length || 1;
  return Math.min(1, sum / days);
}

/** Streak of consecutive days completed, counting backwards from today (or yesterday if today not done). */
export function currentStreak(habit: HabitLike, logs: LogLike[], todayStr: string): number {
  const done = new Set(
    logs.filter((l) => l.habit_id === habit.id && isCompleted(habit, l)).map((l) => l.log_date),
  );
  if (done.size === 0) return 0;

  const [y, m, d] = todayStr.split('-').map(Number);
  const cursor = new Date(y, m - 1, d);
  const fmt = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;

  let streak = 0;
  if (!done.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (done.has(fmt(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
