import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BookOpen, Check, Clock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { handleSupabaseError } from '@/lib/errors';
import { useAuth } from '@/lib/auth';
import { toLocalDateStr } from '@/lib/date';
import { usePrayerSettings } from '@/lib/usePrayerSettings';
import type { SurahReminder, SurahReadingEntry } from '@/lib/types';
import { Button, Card, PageHeader, SectionTitle, Badge } from '@/components/ui';

interface SurahInfo {
  number: 56 | 67;
  name: string;
  arabicName: string;
  ayat: number;
  meaning: string;
  defaultTime: string;
}

const SURAHS: SurahInfo[] = [
  { number: 67, name: 'Al-Mulk', arabicName: 'سُورَةُ الْمُلْك', ayat: 30, meaning: 'The Sovereignty', defaultTime: '22:00' },
  { number: 56, name: "Al-Waqi'ah", arabicName: "سُورَةُ الْوَاقِعَة", ayat: 96, meaning: 'The Inevitable Event', defaultTime: '19:30' },
];

export function SurahsPage() {
  const { session } = useAuth();
  const { settings } = usePrayerSettings();
  const [reminders, setReminders] = useState<SurahReminder[]>([]);
  const [history, setHistory] = useState<SurahReadingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [reader, setReader] = useState<SurahInfo | null>(null);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const [remRes, histRes] = await Promise.all([
        supabase.from('surah_reminders').select('*'),
        supabase.from('surah_reading_history').select('*').order('read_date', { ascending: false }).limit(60),
      ]);
      if (remRes.data) setReminders(remRes.data);
      if (histRes.data) setHistory(histRes.data);
      setLoading(false);
    })();
  }, [session]);

  const today = toLocalDateStr(new Date(), settings.timezone);

  async function saveReminder(surah: 56 | 67, patch: Partial<SurahReminder>) {
    const existing = reminders.find((r) => r.surah_number === surah);
    const payload = {
      surah_number: surah,
      enabled: existing?.enabled ?? false,
      time_of_day: existing?.time_of_day ?? SURAHS.find((s) => s.number === surah)!.defaultTime,
      ...patch,
    };
    const { data, error } = await supabase
      .from('surah_reminders')
      .upsert(payload, { onConflict: 'user_id,surah_number' })
      .select()
      .single();
    if (error || !data) {
      toast.error(handleSupabaseError(error, 'save reminder'));
      return;
    }
    setReminders((prev) => [...prev.filter((r) => r.surah_number !== surah), data]);
  }

  async function markRead(surah: 56 | 67) {
    const { error } = await supabase.from('surah_reading_history').insert({
      surah_number: surah,
      read_date: today,
    });
    if (error) {
      if (error.code === '23505') {
        toast.info('Already recorded as read today');
      } else {
        toast.error(handleSupabaseError(error, 'save reading history'));
      }
      return;
    }
    setHistory((prev) => [{ id: 'tmp', surah_number: surah, read_date: today }, ...prev]);
    toast.success('Marked as read today — Barakallahu feek');
  }

  function readToday(surah: 56 | 67) {
    return history.some((h) => h.surah_number === surah && h.read_date === today);
  }

  const monthReads = history.filter((h) => h.read_date.startsWith(today.slice(0, 7)));

  if (loading) return null;

  return (
    <div className="space-y-8">
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-noor-ink-secondary">
          Reflection / Quranic Surahs
        </p>
        <PageHeader title="Surah Reminders" subtitle="Al-Mulk before sleeping, Al-Waqi'ah after Maghrib — or your own times." />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {SURAHS.map((s) => {
          const rem = reminders.find((r) => r.surah_number === s.number);
          const read = readToday(s.number);
          return (
            <Card key={s.number} className="flex flex-col p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-fraunces text-xl font-semibold text-noor-ink-primary">Surah {s.name}</p>
                  <p className="mt-1 font-arabic text-2xl text-noor-olive-dark">{s.arabicName}</p>
                </div>
                {read && <Badge tone="success">Read today</Badge>}
              </div>
              <p className="mt-2 text-xs text-noor-ink-secondary">
                {s.ayat} ayat · {s.meaning}
              </p>

              <div className="mt-4 flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-noor-ink-secondary">
                  <Clock className="h-3.5 w-3.5" />
                  Reminder
                  <input
                    type="time"
                    value={rem?.time_of_day ?? s.defaultTime}
                    onChange={(e) => saveReminder(s.number, { time_of_day: e.target.value })}
                    className="rounded-lg border border-noor-border bg-noor-input px-2.5 py-1 text-xs text-noor-ink-primary focus:border-noor-olive-dark focus:outline-none"
                  />
                </label>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(rem?.enabled)}
                  onClick={() => saveReminder(s.number, { enabled: !rem?.enabled })}
                  className={`flex h-6 w-11 shrink-0 items-center rounded-full p-[3px] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-noor-olive ${
                    rem?.enabled ? 'bg-noor-olive-dark' : 'bg-noor-border'
                  }`}
                  aria-label={`Toggle reminder for Surah ${s.name}`}
                >
                  <span
                    className={`h-[18px] w-[18px] rounded-full bg-noor-card shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      rem?.enabled ? 'translate-x-[20px]' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="mt-5 flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setReader(s)} fullWidth>
                  <BookOpen className="h-4 w-4" /> Read
                </Button>
                <Button size="sm" onClick={() => markRead(s.number)} disabled={read} fullWidth>
                  <Check className="h-4 w-4" /> {read ? 'Done' : 'Mark read'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <div>
        <SectionTitle>Reading history</SectionTitle>
        {history.length === 0 ? (
          <p className="text-sm text-noor-ink-secondary">No readings recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {monthReads.map((h) => {
              const s = SURAHS.find((x) => x.number === h.surah_number);
              return (
                <Card key={`${h.surah_number}-${h.read_date}`} className="flex items-center justify-between py-3">
                  <span className="text-sm font-medium text-noor-ink-primary">Surah {s?.name}</span>
                  <span className="text-xs text-noor-ink-secondary">{h.read_date}</span>
                </Card>
              );
            })}
            <p className="pt-2 text-center text-xs text-noor-ink-secondary">
              {monthReads.length} readings this month
            </p>
          </div>
        )}
      </div>

      {/* Reader */}
      {reader && (
        <div className="fixed inset-0 z-50 flex flex-col bg-noor-background">
          <div className="flex items-center justify-between border-b border-noor-border bg-noor-surface px-4 py-4">
            <div>
              <p className="font-fraunces text-lg font-semibold text-noor-ink-primary">Surah {reader.name}</p>
              <p className="text-xs text-noor-ink-secondary">{reader.ayat} ayat · {reader.meaning}</p>
            </div>
            <button onClick={() => setReader(null)} className="text-sm font-medium text-noor-ink-secondary hover:text-noor-ink-primary">
              Close
            </button>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <p className="font-arabic text-4xl leading-loose text-noor-olive-dark">{reader.arabicName}</p>
            <p className="mt-6 max-w-md text-sm leading-relaxed text-noor-ink-secondary">
              The full verified Arabic text, transliteration, translation and recitation audio are
              delivered by the reading view. Mark the Surah as read once complete.
            </p>
            <Button
              className="mt-8"
              onClick={() => {
                markRead(reader.number);
                setReader(null);
              }}
            >
              <Check className="h-4 w-4" /> Mark as read today
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
