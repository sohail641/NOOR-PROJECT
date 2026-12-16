import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { RotateCcw, Undo2, Plus, Pencil, Trash2, RotateCw } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { toLocalDateStr } from '@/lib/date';
import { usePrayerSettings } from '@/lib/usePrayerSettings';
import { handleSupabaseError } from '@/lib/errors';
import {
  buildArchivePayload,
  buildRestorePayload,
  canManageCustomType,
  getArchivedCustomItems,
  getVisibleItems,
  pickNextAvailableItem,
  validateCustomTypeForm,
} from '@/lib/customTypes';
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
  const [editingZikr, setEditingZikr] = useState<TasbeehType | null>(null);
  const [editForm, setEditForm] = useState({ name: '', arabic: '', translation: '', target: '33' });
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmArchiveZikr, setConfirmArchiveZikr] = useState<TasbeehType | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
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
        const visible = getVisibleItems(typesRes.data);
        const initial = visible[0] ?? null;
        setSelected(initial);
        if (initial) setTarget(initial.default_target);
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
      if (error?.code === '23505') {
        toast.error('You already have an item with this name (it may be archived).');
      } else {
        toast.error(handleSupabaseError(error, 'create zikr'));
      }
      return;
    }
    setTypes((prev) => [...prev, data]);
    setSelected(data);
    setTarget(data.default_target);
    setShowCustom(false);
    setCustomName('');
    setCustomArabic('');
    toast.success('Custom zikr added');
  }

  function hasUnsavedCountFor(itemId: string): boolean {
    return selected?.id === itemId && count > 0;
  }

  function openEditModal(t: TasbeehType) {
    if (hasUnsavedCountFor(t.id)) {
      toast.error('Please save or reset your current count before editing this item.');
      return;
    }
    setEditingZikr(t);
    setEditForm({
      name: t.name,
      arabic: t.arabic ?? '',
      translation: t.translation ?? '',
      target: String(t.default_target),
    });
  }

  function openRemoveModal(t: TasbeehType) {
    if (hasUnsavedCountFor(t.id)) {
      toast.error('Please save or reset your current count before removing this item.');
      return;
    }
    setConfirmArchiveZikr(t);
  }

  async function saveEditZikr() {
    if (!editingZikr || savingEdit) return;
    const check = validateCustomTypeForm({
      name: editForm.name,
      countValue: editForm.target,
      countLabel: 'Default target',
    });
    if (!check.ok) {
      toast.error(check.error);
      return;
    }

    setSavingEdit(true);
    try {
      const { data, error } = await supabase
        .from('tasbeeh_types')
        .update({
          name: check.name,
          arabic: editForm.arabic.trim() || null,
          translation: editForm.translation.trim() || null,
          default_target: check.countValue,
        })
        .eq('id', editingZikr.id)
        .select()
        .single();

      if (error || !data) {
        if (error?.code === '23505') {
          toast.error('You already have an item with this name (it may be archived).');
        } else {
          toast.error(handleSupabaseError(error, 'update zikr'));
        }
        return;
      }

      setTypes((prev) => prev.map((t) => (t.id === data.id ? data : t)));
      if (selected?.id === data.id) {
        setSelected(data);
        setTarget(data.default_target);
      }
      setEditingZikr(null);
      toast.success('Zikr updated');
    } finally {
      setSavingEdit(false);
    }
  }

  async function archiveZikr() {
    if (!confirmArchiveZikr || archiving) return;
    if (hasUnsavedCountFor(confirmArchiveZikr.id)) {
      toast.error('Please save or reset your current count before removing this item.');
      return;
    }
    setArchiving(true);
    try {
      const { data, error } = await supabase
        .from('tasbeeh_types')
        .update(buildArchivePayload())
        .eq('id', confirmArchiveZikr.id)
        .select()
        .single();

      if (error || !data) {
        toast.error(handleSupabaseError(error, 'remove zikr'));
        return;
      }

      const nextTypes = types.map((t) => (t.id === data.id ? data : t));
      setTypes(nextTypes);
      if (selected?.id === data.id) {
        const nextSelected = pickNextAvailableItem(nextTypes, data.id);
        setSelected(nextSelected);
        setTarget(nextSelected?.default_target ?? 33);
        setCount(0);
        setSessionStartedAt(null);
        setClientId(null);
      }
      setConfirmArchiveZikr(null);
      toast.success('Zikr hidden; past counts are kept');
    } finally {
      setArchiving(false);
    }
  }

  async function restoreZikr(t: TasbeehType) {
    if (restoringId) return;
    setRestoringId(t.id);
    try {
      const { data, error } = await supabase
        .from('tasbeeh_types')
        .update(buildRestorePayload())
        .eq('id', t.id)
        .select()
        .single();

      if (error || !data) {
        toast.error(handleSupabaseError(error, 'restore zikr'));
        return;
      }

      setTypes((prev) => prev.map((item) => (item.id === data.id ? data : item)));
      toast.success('Zikr restored');
    } finally {
      setRestoringId(null);
    }
  }

  const visibleTypes = useMemo(() => getVisibleItems(types), [types]);
  const archivedTypes = useMemo(
    () => getArchivedCustomItems(types, session?.user.id),
    [types, session?.user.id],
  );
  const canManageSelected = canManageCustomType(selected, session?.user.id);

  if (loading) return null;

  return (
    <div>
      <PageHeader title="Digital Tasbeeh" subtitle="Tap the circle. Every remembrance is recorded." />

      {/* Zikr selector */}
      <div className="mb-8 flex gap-2 overflow-x-auto pb-2 no-scrollbar">
        {visibleTypes.map((t) => (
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
          <div className="mb-2 flex flex-wrap items-center justify-center gap-2">
            <p className="text-center text-xl font-bold text-noor-ink-primary">{selected.name}</p>
            {canManageSelected && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEditModal(selected)}
                  className="inline-flex items-center gap-1 rounded-lg border border-noor-border px-2 py-1 text-xs text-noor-ink-secondary transition-colors hover:border-noor-gold/40 hover:text-noor-gold-light"
                  aria-label="Edit custom zikr"
                >
                  <Pencil className="h-3 w-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => openRemoveModal(selected)}
                  className="inline-flex items-center gap-1 rounded-lg border border-noor-border px-2 py-1 text-xs text-noor-ink-secondary transition-colors hover:border-noor-error/50 hover:text-noor-error"
                  aria-label="Remove custom zikr"
                >
                  <Trash2 className="h-3 w-3" /> Remove
                </button>
              </div>
            )}
          </div>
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

      {archivedTypes.length > 0 && (
        <div className="mt-8">
          <SectionTitle>Archived</SectionTitle>
          <div className="space-y-2">
            {archivedTypes.map((t) => (
              <Card key={t.id} className="flex items-center justify-between py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-noor-ink-primary">{t.name}</p>
                  <p className="text-xs text-noor-ink-secondary">Default target {t.default_target}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={restoringId === t.id}
                  onClick={() => restoreZikr(t)}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  {restoringId === t.id ? 'Restoring…' : 'Restore'}
                </Button>
              </Card>
            ))}
          </div>
        </div>
      )}

      <Modal open={showCustom} onClose={() => setShowCustom(false)} title="Add custom zikr">
        <div className="space-y-4">
          <Input label="Name" value={customName} onChange={setCustomName} placeholder="e.g. Subhanallahi wa bihamdihi" />
          <Input label="Arabic (optional)" value={customArabic} onChange={setCustomArabic} placeholder="سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ" />
          <Button fullWidth onClick={addCustomZikr} disabled={!customName.trim()}>Add zikr</Button>
        </div>
      </Modal>

      <Modal open={Boolean(editingZikr)} onClose={() => !savingEdit && setEditingZikr(null)} title="Edit custom zikr">
        <div className="space-y-4">
          <Input
            label="Name"
            value={editForm.name}
            onChange={(v) => setEditForm({ ...editForm, name: v })}
            placeholder="e.g. Subhanallahi wa bihamdihi"
          />
          <Input
            label="Arabic (optional)"
            value={editForm.arabic}
            onChange={(v) => setEditForm({ ...editForm, arabic: v })}
          />
          <Input
            label="Translation (optional)"
            value={editForm.translation}
            onChange={(v) => setEditForm({ ...editForm, translation: v })}
          />
          <Input
            label="Default target"
            type="text"
            value={editForm.target}
            onChange={(v) => setEditForm({ ...editForm, target: v })}
            placeholder="e.g. 33"
          />
          <Button fullWidth onClick={saveEditZikr} disabled={savingEdit || !editForm.name.trim()}>
            {savingEdit ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(confirmArchiveZikr)}
        onClose={() => !archiving && setConfirmArchiveZikr(null)}
        title="Remove custom zikr"
      >
        <div className="space-y-4">
          <p className="text-sm text-noor-ink-secondary">
            <span className="font-semibold text-noor-ink-primary">{confirmArchiveZikr?.name}</span> will be hidden and past counts are kept.
          </p>
          <div className="flex gap-3">
            <Button variant="outline" fullWidth disabled={archiving} onClick={() => setConfirmArchiveZikr(null)}>
              Cancel
            </Button>
            <Button variant="danger" fullWidth disabled={archiving} onClick={archiveZikr}>
              {archiving ? 'Removing…' : 'Remove'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
