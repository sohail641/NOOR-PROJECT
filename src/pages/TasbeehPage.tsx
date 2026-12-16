import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { RotateCcw, Undo2, Plus } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { toLocalDateStr } from '@/lib/date';
import { usePrayerSettings } from '@/lib/usePrayerSettings';
import { handleSupabaseError } from '@/lib/errors';
import {
  buildSaveTasbeehParams,
  generateClientSessionId,
  parseSaveTasbeehResult,
} from '@/lib/sessionSave';
import { buildSessionTimestamps, parsePositiveInteger } from '@/lib/validation';
import type { TasbeehType, TasbeehDailyTotal } from '@/lib/types';
import { Button, Card, PageHeader, ProgressRing, Modal, Input, SectionTitle, EmptyState } from '@/components/ui';

const TARGETS = [33, 100, 500];

export function TasbeehPage() {
  const { session } = useAuth();
  const { settings } = usePrayerSettings();
  const [types, setTypes] = useState<TasbeehType[]>([]);
  const [selected, setSelected] = useState<TasbeehType | null>(null);
  const [count, setCount] = useState(0);
  const [sessionStartedAt, setSessionStartedAt] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [target, setTarget] = useState(33);
  const [history, setHistory] = useState<TasbeehDailyTotal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCustom, setShowCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customArabic, setCustomArabic] = useState('');
  const [customTargetInput, setCustomTargetInput] = useState('');
  const [pastSessions, setPastSessions] = useState<{ id: string; count: number; started_at: string; type_id: string }[]>([]);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const [typesRes, totalsRes, sessionsRes] = await Promise.all([
        supabase.from('tasbeeh_types').select('*').order('sort_order'),
        supabase.from('tasbeeh_daily_totals').select('*').order('total_date', { ascending: false }).limit(60),
        supabase.from('tasbeeh_sessions').select('*').order('started_at', { ascending: false }).limit(20),
      ]);
      if (typesRes.data) {
        setTypes(typesRes.data);
        setSelected(typesRes.data[0] ?? null);
      }
      if (totalsRes.data) setHistory(totalsRes.data);
      if (sessionsRes.data) setPastSessions(sessionsRes.data);
      setLoading(false);
    })();
  }, [session]);

  const today = toLocalDateStr(new Date(), settings.timezone);

  const dailyTotal = useMemo(() => {
    if (!selected) return 0;
    return history.find((h) => h.type_id === selected.id && h.total_date === today)?.total ?? 0;
  }, [history, selected, today]);

  const lifetimeTotal = useMemo(
    () => (selected ? history.filter((h) => h.type_id === selected.id).reduce((s, h) => s + h.total, 0) : 0),
    [history, selected],
  );

  function tap() {
    if (!selected) return;
    navigator.vibrate?.(15);
    if (count === 0) {
      setSessionStartedAt(new Date().toISOString());
      setClientId((prev) => prev ?? generateClientSessionId());
    }
    const next = count + 1;
    setCount(next);
    if (next === target) toast.success(`Target of ${target} reached — Alhamdulillah`);
  }

  function undo() {
    setCount((c) => {
      const next = Math.max(0, c - 1);
      if (next === 0) {
        setSessionStartedAt(null);
        setClientId(null);
      }
      return next;
    });
  }

  function applyCustomTarget() {
    const parsed = parsePositiveInteger(customTargetInput);
    if (parsed === null) {
      toast.error('Target must be a whole number of at least 1.');
      return;
    }
    setTarget(parsed);
    setCustomTargetInput('');
  }

  async function saveSession() {
    if (!selected || count === 0 || saving) return;
    if (!Number.isInteger(target) || target < 1) {
      toast.error('Target must be a whole number of at least 1.');
      return;
    }

    const activeClientId = clientId ?? generateClientSessionId();
    if (!clientId) setClientId(activeClientId);

    const existing = history.find((h) => h.type_id === selected.id && h.total_date === today);
    const timestamps = buildSessionTimestamps(sessionStartedAt);
    const params = buildSaveTasbeehParams({
      clientId: activeClientId,
      typeId: selected.id,
      count,
      target,
      startedAt: timestamps.started_at,
      finishedAt: timestamps.finished_at,
      totalDate: today,
    });

    setSaving(true);
    try {
      const { data, error } = await supabase.rpc('save_tasbeeh_session', params);
      if (error) {
        toast.error(handleSupabaseError(error, 'save session'));
        return;
      }
      const parsed = parseSaveTasbeehResult(data);
      const savedTotal: TasbeehDailyTotal = parsed?.daily_total ?? {
        id: existing?.id ?? `local-${selected.id}-${today}`,
        total_date: today,
        type_id: selected.id,
        total: (existing?.total ?? 0) + count,
      };
      setHistory((prev) => [
        savedTotal,
        ...prev.filter((h) => !(h.type_id === selected.id && h.total_date === today)),
      ]);
      if (parsed?.session) {
        const savedSession = parsed.session;
        setPastSessions((prev) => [
          savedSession,
          ...prev.filter((s) => s.id !== savedSession.id),
        ]);
      }
      toast.success(`Session saved: ${count}× ${selected.name}`);
      setCount(0);
      setSessionStartedAt(null);
      setClientId(null);
    } catch (err) {
      toast.error(handleSupabaseError(err, 'save session'));
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    if (count > 0) {
      toast('Counter reset without saving', { description: 'Tap "Save session" to keep your count.' });
    }
    setCount(0);
    setSessionStartedAt(null);
    setClientId(null);
  }

  async function addCustomZikr() {
    if (!customName.trim() || !session) return;
    const { data, error } = await supabase
      .from('tasbeeh_types')
      .insert({
        user_id: session.user.id,
        name: customName.trim(),
        arabic: customArabic.trim() || null,
        default_target: 33,
        is_system: false,
        sort_order: 99,
      })
      .select()
      .single();
    if (error || !data) {
      toast.error(handleSupabaseError(error, 'create zikr'));
      return;
    }
    setTypes((prev) => [...prev, data]);
    setSelected(data);
    setShowCustom(false);
    setCustomName('');
    setCustomArabic('');
    toast.success('Custom zikr added');
  }

  if (loading) return null;

  return (
    <div>
      <PageHeader title="Digital Tasbeeh" subtitle="Tap the circle. Every remembrance is recorded." />

      {/* Zikr selector */}
      <div className="mb-8 flex gap-2 overflow-x-auto pb-2 no-scrollbar">
        {types.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setSelected(t);
              setTarget(t.default_target);
              setCount(0);
              setSessionStartedAt(null);
              setClientId(null);
            }}
            className={`shrink-0 rounded-xl border px-4 py-2 text-sm font-medium transition-all ${
              selected?.id === t.id
                ? 'border-noor-gold/60 bg-noor-gold/10 text-noor-gold-light'
                : 'border-noor-border bg-noor-card text-noor-ink-secondary hover:border-noor-gold/30'
            }`}
          >
            {t.name}
          </button>
        ))}
        <button
          onClick={() => setShowCustom(true)}
          className="flex shrink-0 items-center gap-1.5 rounded-xl border border-dashed border-noor-border px-4 py-2 text-sm text-noor-ink-secondary transition-colors hover:border-noor-gold/40 hover:text-noor-gold-light"
        >
          <Plus className="h-4 w-4" /> Custom
        </button>
      </div>

      {selected && (
        <div className="mb-8 flex flex-col items-center">
          <p className="mb-2 text-center text-xl font-bold text-noor-ink-primary">{selected.name}</p>
          {selected.arabic?.trim() && selected.arabic.trim() !== selected.name && (
            <p className="mb-6 text-center text-3xl font-arabic leading-relaxed text-noor-gold-light">{selected.arabic}</p>
          )}
          {selected.translation?.trim() && (
            <p className="mb-6 text-center text-sm italic text-noor-ink-secondary">{selected.translation}</p>
          )}

          <button onClick={tap} className="group transition-transform active:scale-95" aria-label="Count">
            <ProgressRing
              progress={target > 0 ? count / target : 0}
              size={240}
              stroke={10}
              label={
                <div className="flex flex-col items-center">
                  <span className="text-6xl font-extrabold text-noor-ink-primary group-hover:text-noor-gold-light">
                    {count}
                  </span>
                  <span className="mt-1 text-xs text-noor-ink-secondary">of {target}</span>
                </div>
              }
            />
          </button>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {TARGETS.map((t) => (
              <button
                key={t}
                onClick={() => setTarget(t)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  target === t
                    ? 'border-noor-gold/60 bg-noor-gold/10 text-noor-gold-light'
                    : 'border-noor-border text-noor-ink-secondary hover:border-noor-gold/40'
                }`}
              >
                {t}
              </button>
            ))}
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                inputMode="numeric"
                value={customTargetInput}
                onChange={(e) => setCustomTargetInput(e.target.value)}
                placeholder="Custom"
                aria-label="Custom target"
                className="w-20 rounded-lg border border-noor-border bg-noor-background px-2.5 py-1.5 text-xs text-noor-ink-primary focus:border-noor-gold/60 focus:outline-none"
              />
              <Button variant="outline" size="sm" onClick={applyCustomTarget}>Set</Button>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={undo}>
              <Undo2 className="h-4 w-4" /> Undo
            </Button>
            <Button onClick={saveSession} disabled={count === 0 || saving}>
              {saving ? 'Saving…' : 'Save session'}
            </Button>
            <Button variant="ghost" size="sm" onClick={reset}>
              <RotateCcw className="h-4 w-4" /> Reset
            </Button>
          </div>

          <div className="mt-8 grid w-full max-w-md grid-cols-2 gap-4">
            <Card className="text-center">
              <p className="text-2xl font-bold text-noor-gold-light">{dailyTotal.toLocaleString()}</p>
              <p className="text-xs text-noor-ink-secondary">Today</p>
            </Card>
            <Card className="text-center">
              <p className="text-2xl font-bold text-noor-ink-primary">{lifetimeTotal.toLocaleString()}</p>
              <p className="text-xs text-noor-ink-secondary">All time</p>
            </Card>
          </div>
        </div>
      )}

      {/* Recent sessions */}
      <SectionTitle>Recent sessions</SectionTitle>
      {pastSessions.length === 0 ? (
        <EmptyState title="No sessions yet" subtitle="Your saved counting sessions will appear here." />
      ) : (
        <div className="space-y-2">
          {pastSessions.map((s) => {
            const t = types.find((x) => x.id === s.type_id);
            return (
              <Card key={s.id} className="flex items-center justify-between py-3">
                <span className="text-sm text-noor-ink-primary">{t?.name ?? 'Zikr'}</span>
                <div className="flex items-center gap-3 text-sm">
                  <span className="font-bold text-noor-gold-light">{s.count}×</span>
                  <span className="text-xs text-noor-ink-secondary">
                    {new Date(s.started_at).toLocaleDateString('en', { day: 'numeric', month: 'short' })}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={showCustom} onClose={() => setShowCustom(false)} title="Add custom zikr">
        <div className="space-y-4">
          <Input label="Name" value={customName} onChange={setCustomName} placeholder="e.g. Subhanallahi wa bihamdihi" />
          <Input label="Arabic (optional)" value={customArabic} onChange={setCustomArabic} placeholder="سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ" />
          <Button fullWidth onClick={addCustomZikr} disabled={!customName.trim()}>Add zikr</Button>
        </div>
      </Modal>
    </div>
  );
}
