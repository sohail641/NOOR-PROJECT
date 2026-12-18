import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Heart, Undo2, Plus, Pencil, Trash2, RotateCw } from 'lucide-react';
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
  buildSaveDuroodParams,
  generateClientSessionId,
  parseSaveDuroodResult,
} from '@/lib/sessionSave';
import { buildSessionTimestamps, parsePositiveInteger } from '@/lib/validation';
import type { DuroodType, DuroodDailyTotal } from '@/lib/types';
import { Button, Card, PageHeader, ProgressRing, Modal, Input, Badge, SectionTitle } from '@/components/ui';

export function DuroodPage() {
  const { session } = useAuth();
  const { settings } = usePrayerSettings();
  const [types, setTypes] = useState<DuroodType[]>([]);
  const [favourites, setFavourites] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<DuroodType | null>(null);
  const [count, setCount] = useState(0);
  const [sessionStartedAt, setSessionStartedAt] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [totals, setTotals] = useState<DuroodDailyTotal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCustom, setShowCustom] = useState(false);
  const [form, setForm] = useState({ name: '', arabic: '', goal: '100' });
  const [editingDurood, setEditingDurood] = useState<DuroodType | null>(null);
  const [editForm, setEditForm] = useState({ name: '', arabic: '', translation: '', goal: '100' });
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmArchiveDurood, setConfirmArchiveDurood] = useState<DuroodType | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const [typesRes, totalsRes, favRes] = await Promise.all([
        supabase.from('durood_types').select('*').order('sort_order'),
        supabase.from('durood_daily_totals').select('*').order('total_date', { ascending: false }).limit(60),
        supabase.from('user_durood_favourites').select('durood_type_id'),
      ]);
      if (typesRes.data) {
        setTypes(typesRes.data);
        const visible = getVisibleItems(typesRes.data);
        setSelected(visible[0] ?? null);
      }
      if (totalsRes.data) setTotals(totalsRes.data);
      if (favRes.data) {
        setFavourites(new Set(favRes.data.map((f) => f.durood_type_id)));
      }
      setLoading(false);
    })();
  }, [session]);

  const today = toLocalDateStr(new Date(), settings.timezone);

  const dailyTotal = useMemo(() => {
    if (!selected) return 0;
    return totals.find((h) => h.type_id === selected.id && h.total_date === today)?.total ?? 0;
  }, [totals, selected, today]);

  const lifetimeTotal = useMemo(
    () => (selected ? totals.filter((h) => h.type_id === selected.id).reduce((s, h) => s + h.total, 0) : 0),
    [totals, selected],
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
    if ((dailyTotal + next) % selected.daily_goal === 0) {
      toast.success(`Daily goal of ${selected.daily_goal} reached`);
    }
  }

  async function saveSession() {
    if (!selected || count === 0 || saving) return;
    const activeClientId = clientId ?? generateClientSessionId();
    if (!clientId) setClientId(activeClientId);

    const existing = totals.find((h) => h.type_id === selected.id && h.total_date === today);
    const timestamps = buildSessionTimestamps(sessionStartedAt);
    const params = buildSaveDuroodParams({
      clientId: activeClientId,
      typeId: selected.id,
      count,
      startedAt: timestamps.started_at,
      finishedAt: timestamps.finished_at,
      totalDate: today,
    });

    setSaving(true);
    try {
      const { data, error } = await supabase.rpc('save_durood_session', params);
      if (error) {
        toast.error(handleSupabaseError(error, 'save session'));
        return;
      }
      const parsed = parseSaveDuroodResult(data);
      const savedTotal: DuroodDailyTotal = parsed?.daily_total ?? {
        id: existing?.id ?? `local-${selected.id}-${today}`,
        total_date: today,
        type_id: selected.id,
        total: (existing?.total ?? 0) + count,
      };
      setTotals((prev) => [
        savedTotal,
        ...prev.filter((h) => !(h.type_id === selected.id && h.total_date === today)),
      ]);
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

  async function toggleFavourite(t: DuroodType) {
    const isFav = favourites.has(t.id);
    if (isFav) {
      const { error } = await supabase
        .from('user_durood_favourites')
        .delete()
        .eq('durood_type_id', t.id);
      if (error) {
        toast.error(handleSupabaseError(error, 'update favourites'));
        return;
      }
      setFavourites((prev) => {
        const next = new Set(prev);
        next.delete(t.id);
        return next;
      });
    } else {
      const { error } = await supabase
        .from('user_durood_favourites')
        .insert({ durood_type_id: t.id });
      if (error) {
        toast.error(handleSupabaseError(error, 'update favourites'));
        return;
      }
      setFavourites((prev) => new Set(prev).add(t.id));
    }
  }

  async function addCustom() {
    if (!form.name.trim() || !session) return;
    const goal = parsePositiveInteger(form.goal);
    if (goal === null) {
      toast.error('Daily goal must be a whole number of at least 1.');
      return;
    }
    const { data, error } = await supabase
      .from('durood_types')
      .insert({
        user_id: session.user.id,
        name: form.name.trim(),
        arabic: form.arabic.trim() || null,
        daily_goal: goal,
        is_system: false,
        sort_order: 99,
      })
      .select()
      .single();
    if (error || !data) {
      if (error?.code === '23505') {
        toast.error('You already have an item with this name (it may be archived).');
      } else {
        toast.error(handleSupabaseError(error, 'create Durood'));
      }
      return;
    }
    setTypes((prev) => [...prev, data]);
    setSelected(data);
    setShowCustom(false);
    setForm({ name: '', arabic: '', goal: '100' });
    toast.success('Durood added');
  }

  function hasUnsavedCountFor(itemId: string): boolean {
    return selected?.id === itemId && count > 0;
  }

  function openEditModal(t: DuroodType) {
    if (hasUnsavedCountFor(t.id)) {
      toast.error('Please save or reset your current count before editing this item.');
      return;
    }
    setEditingDurood(t);
    setEditForm({
      name: t.name,
      arabic: t.arabic ?? '',
      translation: t.translation ?? '',
      goal: String(t.daily_goal),
    });
  }

  function openRemoveModal(t: DuroodType) {
    if (hasUnsavedCountFor(t.id)) {
      toast.error('Please save or reset your current count before removing this item.');
      return;
    }
    setConfirmArchiveDurood(t);
  }

  async function saveEditDurood() {
    if (!editingDurood || savingEdit) return;
    const check = validateCustomTypeForm({
      name: editForm.name,
      countValue: editForm.goal,
      countLabel: 'Daily goal',
    });
    if (!check.ok) {
      toast.error(check.error);
      return;
    }

    setSavingEdit(true);
    try {
      const { data, error } = await supabase
        .from('durood_types')
        .update({
          name: check.name,
          arabic: editForm.arabic.trim() || null,
          translation: editForm.translation.trim() || null,
          daily_goal: check.countValue,
        })
        .eq('id', editingDurood.id)
        .select()
        .single();

      if (error || !data) {
        if (error?.code === '23505') {
          toast.error('You already have an item with this name (it may be archived).');
        } else {
          toast.error(handleSupabaseError(error, 'update Durood'));
        }
        return;
      }

      setTypes((prev) => prev.map((t) => (t.id === data.id ? data : t)));
      if (selected?.id === data.id) {
        setSelected(data);
      }
      setEditingDurood(null);
      toast.success('Durood updated');
    } finally {
      setSavingEdit(false);
    }
  }

  async function archiveDurood() {
    if (!confirmArchiveDurood || archiving) return;
    if (hasUnsavedCountFor(confirmArchiveDurood.id)) {
      toast.error('Please save or reset your current count before removing this item.');
      return;
    }
    setArchiving(true);
    try {
      const { data, error } = await supabase
        .from('durood_types')
        .update(buildArchivePayload())
        .eq('id', confirmArchiveDurood.id)
        .select()
        .single();

      if (error || !data) {
        toast.error(handleSupabaseError(error, 'remove Durood'));
        return;
      }

      const nextTypes = types.map((t) => (t.id === data.id ? data : t));
      setTypes(nextTypes);
      if (selected?.id === data.id) {
        setSelected(pickNextAvailableItem(nextTypes, data.id));
        setCount(0);
        setSessionStartedAt(null);
        setClientId(null);
      }
      setConfirmArchiveDurood(null);
      toast.success('Durood hidden; past counts are kept');
    } finally {
      setArchiving(false);
    }
  }

  async function restoreDurood(t: DuroodType) {
    if (restoringId) return;
    setRestoringId(t.id);
    try {
      const { data, error } = await supabase
        .from('durood_types')
        .update(buildRestorePayload())
        .eq('id', t.id)
        .select()
        .single();

      if (error || !data) {
        toast.error(handleSupabaseError(error, 'restore Durood'));
        return;
      }

      setTypes((prev) => prev.map((item) => (item.id === data.id ? data : item)));
      toast.success('Durood restored');
    } finally {
      setRestoringId(null);
    }
  }

  const visibleTypes = useMemo(() => getVisibleItems(types), [types]);
  const archivedTypes = useMemo(
    () => getArchivedCustomItems(types, session?.user.id),
    [types, session?.user.id],
  );

  if (loading) return null;

  const canManageSelected = canManageCustomType(selected, session?.user.id);

  return (
    <div className="space-y-8">
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-noor-ink-secondary">
          Worship / Salawat
        </p>
        <PageHeader
          title="Durood"
          subtitle="Send blessings upon the Prophet ﷺ"
          action={
            <Button variant="outline" size="sm" onClick={() => setShowCustom(true)}>
              <Plus className="h-4 w-4" /> Custom Durood
            </Button>
          }
        />
      </div>

      {selected && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Current session + Today/Lifetime */}
          <div className="space-y-4 lg:col-span-6">
            <Card className="border-noor-olive/45 bg-noor-olive-soft/55 p-6 sm:p-8">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-noor-ink-secondary">
                    Current session
                  </p>
                  <h2 className="mt-1 font-fraunces text-2xl font-semibold text-noor-ink-primary">
                    {selected.name}
                  </h2>
                </div>
                <Badge tone={dailyTotal >= selected.daily_goal ? 'success' : 'gold'}>
                  Goal {selected.daily_goal}
                </Badge>
              </div>

              <div className="my-6 flex justify-center">
                <button
                  onClick={tap}
                  className="group rounded-full transition-transform active:scale-95 focus:outline-none"
                  aria-label="Count"
                >
                  <ProgressRing
                    progress={selected.daily_goal > 0 ? (dailyTotal + count) / selected.daily_goal : 0}
                    size={220}
                    stroke={12}
                    label={
                      <div className="flex flex-col items-center">
                        <span className="font-fraunces text-6xl font-bold text-noor-ink-primary group-hover:text-noor-olive-dark">
                          {count}
                        </span>
                        <span className="mt-1 text-xs font-medium text-noor-ink-secondary">
                          {dailyTotal} / {selected.daily_goal} today
                        </span>
                      </div>
                    }
                  />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={count === 0}
                  onClick={() =>
                    setCount((c) => {
                      const next = Math.max(0, c - 1);
                      if (next === 0) {
                        setSessionStartedAt(null);
                        setClientId(null);
                      }
                      return next;
                    })
                  }
                >
                  <Undo2 className="h-4 w-4" /> Undo
                </Button>
                <Button onClick={saveSession} disabled={count === 0 || saving}>
                  {saving ? 'Saving…' : 'Save session'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={count === 0}
                  onClick={() => {
                    setCount(0);
                    setSessionStartedAt(null);
                    setClientId(null);
                  }}
                >
                  Reset
                </Button>
              </div>
            </Card>

            <div className="grid grid-cols-2 gap-4">
              <Card className="p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-noor-ink-secondary">
                  Today
                </p>
                <p className="mt-1.5 font-fraunces text-3xl font-bold text-noor-olive-dark">
                  {dailyTotal.toLocaleString()}
                </p>
                <p className="mt-0.5 text-xs text-noor-ink-secondary">Saved counts</p>
              </Card>
              <Card className="p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-noor-ink-secondary">
                  Lifetime
                </p>
                <p className="mt-1.5 font-fraunces text-3xl font-bold text-noor-ink-primary">
                  {lifetimeTotal.toLocaleString()}
                </p>
                <p className="mt-0.5 text-xs text-noor-ink-secondary">All time Durood</p>
              </Card>
            </div>
          </div>

          {/* Right: Selected Durood + Durood entries */}
          <div className="space-y-4 lg:col-span-6">
            <Card className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-noor-ink-secondary">
                    Selected Durood
                  </p>
                  <h3 className="mt-1 font-fraunces text-xl font-semibold text-noor-ink-primary">
                    {selected.name}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleFavourite(selected)}
                    className={`rounded-lg border border-noor-border p-1.5 transition-colors ${
                      favourites.has(selected.id)
                        ? 'border-noor-amber bg-noor-amber/15 text-noor-ink-primary'
                        : 'text-noor-ink-secondary hover:text-noor-ink-primary'
                    }`}
                    aria-label="Favourite"
                  >
                    <Heart className={`h-4 w-4 ${favourites.has(selected.id) ? 'fill-noor-amber text-noor-amber' : ''}`} />
                  </button>
                  {canManageSelected && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(selected)}
                        className="inline-flex items-center gap-1 rounded-lg border border-noor-border px-2.5 py-1 text-xs font-medium text-noor-ink-secondary transition-colors hover:border-noor-olive-dark hover:text-noor-ink-primary"
                        aria-label={`Edit ${selected.name}`}
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => openRemoveModal(selected)}
                        className="inline-flex items-center gap-1 rounded-lg border border-noor-border px-2.5 py-1 text-xs font-medium text-noor-ink-secondary transition-colors hover:border-noor-error/50 hover:text-noor-error"
                        aria-label={`Remove ${selected.name}`}
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    </>
                  )}
                </div>
              </div>

              {selected.arabic?.trim() && selected.arabic.trim() !== selected.name && (
                <p className="mt-4 text-right font-arabic text-2xl leading-loose text-noor-ink-primary" dir="rtl">
                  {selected.arabic}
                </p>
              )}
              {selected.transliteration && (
                <p className="mt-3 text-sm italic text-noor-ink-secondary">{selected.transliteration}</p>
              )}
              {selected.translation && (
                <p className="mt-2 text-sm text-noor-ink-secondary">{selected.translation}</p>
              )}
            </Card>

            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-fraunces text-lg font-semibold text-noor-ink-primary">Durood entries</h3>
                <span className="text-xs text-noor-ink-secondary">{visibleTypes.length} items</span>
              </div>
              <div className="space-y-2">
                {visibleTypes.map((t) => {
                  const tToday = totals.find((h) => h.type_id === t.id && h.total_date === today)?.total ?? 0;
                  const canManage = canManageCustomType(t, session?.user.id);
                  const isActive = selected?.id === t.id;
                  return (
                    <div
                      key={t.id}
                      onClick={() => {
                        setSelected(t);
                        setCount(0);
                        setSessionStartedAt(null);
                        setClientId(null);
                      }}
                      className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                        isActive
                          ? 'border-noor-olive bg-noor-olive-soft shadow-sm'
                          : 'border-noor-border bg-noor-surface/60 hover:bg-noor-card-hover'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-noor-ink-primary">{t.name}</p>
                          <p className="mt-0.5 text-xs text-noor-ink-secondary">
                            {tToday} today · goal {t.daily_goal}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {tToday >= t.daily_goal && <Badge tone="success">Goal reached</Badge>}
                          {canManage && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditModal(t);
                                }}
                                className="rounded p-1 text-noor-ink-secondary transition-colors hover:text-noor-ink-primary"
                                aria-label={`Edit ${t.name}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openRemoveModal(t);
                                }}
                                className="rounded p-1 text-noor-ink-secondary transition-colors hover:text-noor-error"
                                aria-label={`Remove ${t.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavourite(t);
                            }}
                            className={favourites.has(t.id) ? 'text-noor-amber' : 'text-noor-ink-secondary/40 hover:text-noor-amber'}
                            aria-label="Favourite"
                          >
                            <Heart className={`h-4 w-4 ${favourites.has(t.id) ? 'fill-noor-amber' : ''}`} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <button
                  onClick={() => setShowCustom(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-noor-border px-4 py-2.5 text-sm font-medium text-noor-ink-secondary transition-colors hover:border-noor-olive-dark hover:text-noor-ink-primary"
                >
                  <Plus className="h-4 w-4" /> Add custom Durood
                </button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {archivedTypes.length > 0 && (
        <div>
          <SectionTitle>Archived</SectionTitle>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {archivedTypes.map((t) => (
              <Card key={t.id} className="flex items-center justify-between py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-noor-ink-primary">{t.name}</p>
                  <p className="text-xs text-noor-ink-secondary">Daily goal {t.daily_goal}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={restoringId === t.id}
                  onClick={() => restoreDurood(t)}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  {restoringId === t.id ? 'Restoring…' : 'Restore'}
                </Button>
              </Card>
            ))}
          </div>
        </div>
      )}

      <Modal open={showCustom} onClose={() => setShowCustom(false)} title="Add custom Durood">
        <div className="space-y-4">
          <Input label="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="e.g. Durood Tunajjina" />
          <Input label="Arabic text (optional)" value={form.arabic} onChange={(v) => setForm({ ...form, arabic: v })} />
          <Input label="Daily goal" type="text" value={form.goal} onChange={(v) => setForm({ ...form, goal: v })} placeholder="e.g. 100" />
          <Button fullWidth onClick={addCustom} disabled={!form.name.trim()}>Add Durood</Button>
        </div>
      </Modal>

      <Modal open={Boolean(editingDurood)} onClose={() => !savingEdit && setEditingDurood(null)} title="Edit custom Durood">
        <div className="space-y-4">
          <Input
            label="Name"
            value={editForm.name}
            onChange={(v) => setEditForm({ ...editForm, name: v })}
            placeholder="e.g. Durood Tunajjina"
          />
          <Input
            label="Arabic text (optional)"
            value={editForm.arabic}
            onChange={(v) => setEditForm({ ...editForm, arabic: v })}
          />
          <Input
            label="Translation (optional)"
            value={editForm.translation}
            onChange={(v) => setEditForm({ ...editForm, translation: v })}
          />
          <Input
            label="Daily goal"
            type="text"
            value={editForm.goal}
            onChange={(v) => setEditForm({ ...editForm, goal: v })}
            placeholder="e.g. 100"
          />
          <Button fullWidth onClick={saveEditDurood} disabled={savingEdit || !editForm.name.trim()}>
            {savingEdit ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(confirmArchiveDurood)}
        onClose={() => !archiving && setConfirmArchiveDurood(null)}
        title="Remove custom Durood"
      >
        <div className="space-y-4">
          <p className="text-sm text-noor-ink-secondary">
            <span className="font-semibold text-noor-ink-primary">{confirmArchiveDurood?.name}</span> will be hidden and past counts are kept.
          </p>
          <div className="flex gap-3">
            <Button variant="outline" fullWidth disabled={archiving} onClick={() => setConfirmArchiveDurood(null)}>
              Cancel
            </Button>
            <Button variant="danger" fullWidth disabled={archiving} onClick={archiveDurood}>
              {archiving ? 'Removing…' : 'Remove'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
