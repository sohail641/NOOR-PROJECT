import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { SlidersHorizontal, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import type { PrayerName, QazaAdjustment, QazaCompletion, QazaEstimate } from '@/lib/types';
import { PRAYER_LABELS } from '@/lib/types';
import { OBLIGATORY_PRAYERS } from '@/lib/prayer';
import { toLocalDateStr } from '@/lib/date';
import { usePrayerSettings } from '@/lib/usePrayerSettings';
import { handleSupabaseError } from '@/lib/errors';
import {
  estimateQaza,
  generateIdempotencyKey,
  outstandingPerPrayer,
  sumQazaAdjustments,
  sumQazaCompletions,
} from '@/lib/qaza';
import { Button, Card, PageHeader, Input, Badge, SectionTitle, EmptyState, Modal } from '@/components/ui';

interface FormState {
  start_date: string;
  perPrayer: Record<PrayerName, { enabled: boolean; freq: number }>;
  ramadan_excluded: boolean;
}

const DEFAULT_FORM: FormState = {
  start_date: '',
  perPrayer: {
    fajr: { enabled: true, freq: 5 },
    dhuhr: { enabled: true, freq: 3 },
    asr: { enabled: true, freq: 3 },
    maghrib: { enabled: true, freq: 1 },
    isha: { enabled: true, freq: 2 },
  },
  ramadan_excluded: true,
};

export function QazaPage() {
  const { session } = useAuth();
  const { settings } = usePrayerSettings();
  const [estimates, setEstimates] = useState<QazaEstimate[]>([]);
  const [completions, setCompletions] = useState<QazaCompletion[]>([]);
  const [adjustments, setAdjustments] = useState<QazaAdjustment[]>([]);
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [showCalc, setShowCalc] = useState(false);
  const [confirmZeroEstimate, setConfirmZeroEstimate] = useState(false);

  const [completePrayer, setCompletePrayer] = useState<PrayerName | null>(null);
  const [completeCount, setCompleteCount] = useState('1');
  const [completionKey, setCompletionKey] = useState<string | null>(null);
  const [submittingCompletion, setSubmittingCompletion] = useState(false);

  const [showAdjust, setShowAdjust] = useState(false);
  const [adjustPrayer, setAdjustPrayer] = useState<PrayerName>('fajr');
  const [adjustDelta, setAdjustDelta] = useState('0');
  const [adjustReason, setAdjustReason] = useState('');
  const [submittingAdjust, setSubmittingAdjust] = useState(false);

  const today = toLocalDateStr(new Date(), settings.timezone);

  useEffect(() => {
    if (session) load();
  }, [session]);

  async function load() {
    setLoading(true);
    const [estRes, compRes, adjRes] = await Promise.all([
      supabase.from('qaza_estimates').select('*'),
      supabase.from('qaza_completions').select('*'),
      supabase.from('qaza_adjustments').select('*').order('created_at', { ascending: false }),
    ]);
    if (estRes.data) setEstimates(estRes.data);
    if (compRes.data) setCompletions(compRes.data);
    if (adjRes.data) setAdjustments(adjRes.data);
    setLoading(false);
  }

  const estimatesByPrayer = useMemo(() => {
    const map = new Map<PrayerName, number>();
    for (const e of estimates) {
      map.set(e.prayer, e.estimated_outstanding);
    }
    return map;
  }, [estimates]);

  const completionsByPrayer = useMemo(
    () => sumQazaCompletions(completions),
    [completions],
  );

  const adjustmentsByPrayer = useMemo(
    () => sumQazaAdjustments(adjustments),
    [adjustments],
  );

  const summaryRows = useMemo(
    () => outstandingPerPrayer(estimatesByPrayer, completionsByPrayer, adjustmentsByPrayer),
    [estimatesByPrayer, completionsByPrayer, adjustmentsByPrayer],
  );

  const rows = summaryRows.map((s) => ({
    prayer: s.prayer,
    estimate: estimates.find((e) => e.prayer === s.prayer),
    completed: s.completed,
    adjusted: s.adjusted,
    remaining: s.remaining,
  }));

  const totalRemaining = rows.reduce((s, r) => s + r.remaining, 0);
  const totalCompleted = Array.from(completionsByPrayer.values()).reduce((s, n) => s + n, 0);

  const previewResult = useMemo(() => {
    if (!form.start_date || form.start_date >= today) return null;
    return estimateQaza({
      startDate: form.start_date,
      endDate: today,
      ramadanExcluded: form.ramadan_excluded,
      perPrayer: {
        fajr: { weeklyFrequency: form.perPrayer.fajr.enabled ? form.perPrayer.fajr.freq : 0 },
        dhuhr: { weeklyFrequency: form.perPrayer.dhuhr.enabled ? form.perPrayer.dhuhr.freq : 0 },
        asr: { weeklyFrequency: form.perPrayer.asr.enabled ? form.perPrayer.asr.freq : 0 },
        maghrib: { weeklyFrequency: form.perPrayer.maghrib.enabled ? form.perPrayer.maghrib.freq : 0 },
        isha: { weeklyFrequency: form.perPrayer.isha.enabled ? form.perPrayer.isha.freq : 0 },
      },
    });
  }, [form, today]);

  const previewTotal = previewResult
    ? previewResult.perPrayer.reduce((sum, r) => sum + r.missedEstimate, 0)
    : 0;

  async function saveEstimate() {
    if (!form.start_date) {
      toast.error('Please enter the start date when obligatory prayers began for you');
      return;
    }
    if (form.start_date >= today) {
      toast.error('Start date must be before today');
      return;
    }

    const result =
      previewResult ??
      estimateQaza({
        startDate: form.start_date,
        endDate: today,
        ramadanExcluded: form.ramadan_excluded,
        perPrayer: {
          fajr: { weeklyFrequency: form.perPrayer.fajr.enabled ? form.perPrayer.fajr.freq : 0 },
          dhuhr: { weeklyFrequency: form.perPrayer.dhuhr.enabled ? form.perPrayer.dhuhr.freq : 0 },
          asr: { weeklyFrequency: form.perPrayer.asr.enabled ? form.perPrayer.asr.freq : 0 },
          maghrib: { weeklyFrequency: form.perPrayer.maghrib.enabled ? form.perPrayer.maghrib.freq : 0 },
          isha: { weeklyFrequency: form.perPrayer.isha.enabled ? form.perPrayer.isha.freq : 0 },
        },
      });

    const totalEstimate = result.perPrayer.reduce((sum, r) => sum + r.missedEstimate, 0);
    if (totalEstimate === 0 && !confirmZeroEstimate) {
      toast.warning('The calculated total is 0. Confirm below if you really want to save an all-zero estimate.');
      return;
    }

    const rowsToUpsert = result.perPrayer.map((res) => {
      const existing = estimates.find((e) => e.prayer === res.prayer);
      const freq = form.perPrayer[res.prayer].enabled ? form.perPrayer[res.prayer].freq : 0;
      return {
        prayer: res.prayer,
        start_date: form.start_date,
        estimated_outstanding: res.missedEstimate,
        weekly_frequency: freq,
        ramadan_excluded: form.ramadan_excluded,
        updated_at: new Date().toISOString(),
        ...(existing ? { id: existing.id } : {}),
      };
    });

    const { error } = await supabase.from('qaza_estimates').upsert(rowsToUpsert, {
      onConflict: 'user_id,prayer',
    });
    if (error) toast.error(handleSupabaseError(error, 'save estimate'));
    else {
      toast.success('Qaza estimate saved');
      setShowCalc(false);
      setConfirmZeroEstimate(false);
      load();
    }
  }

  function openCompletionModal() {
    setCompletePrayer('fajr');
    setCompleteCount('1');
    setCompletionKey(generateIdempotencyKey());
  }

  async function addCompletion() {
    if (!completePrayer || submittingCompletion) return;
    const n = Math.max(1, Math.min(50, Math.floor(Number(completeCount) || 1)));
    const key = completionKey ?? generateIdempotencyKey();
    setSubmittingCompletion(true);
    try {
      const { error } = await supabase.from('qaza_completions').insert({
        prayer: completePrayer,
        completed_on: today,
        count: n,
        idempotency_key: key,
      });
      if (error) {
        if (error.code === '23505') {
          toast.info('This completion was already recorded');
        } else {
          toast.error(handleSupabaseError(error, 'record completion'));
        }
        return;
      }
      toast.success(`Recorded ${n} Qaza ${PRAYER_LABELS[completePrayer]}`);
      setCompletePrayer(null);
      setCompleteCount('1');
      setCompletionKey(null);
      load();
    } finally {
      setSubmittingCompletion(false);
    }
  }

  async function undoCompletion(id: string) {
    const { error } = await supabase.from('qaza_completions').delete().eq('id', id);
    if (error) toast.error('Could not undo');
    else load();
  }

  async function addAdjustment() {
    if (submittingAdjust) return;
    const delta = Math.trunc(Number(adjustDelta) || 0);
    if (delta === 0) {
      toast.error('Enter a non-zero adjustment');
      return;
    }
    if (!adjustReason.trim()) {
      toast.error('Please enter a reason for the adjustment');
      return;
    }
    setSubmittingAdjust(true);
    try {
      const { error } = await supabase.from('qaza_adjustments').insert({
        prayer: adjustPrayer,
        delta,
        reason: adjustReason.trim(),
      });
      if (error) {
        toast.error(handleSupabaseError(error, 'save adjustment'));
        return;
      }
      toast.success('Adjustment saved');
      setShowAdjust(false);
      setAdjustDelta('0');
      setAdjustReason('');
      load();
    } finally {
      setSubmittingAdjust(false);
    }
  }

  async function removeAdjustment(id: string) {
    const { error } = await supabase.from('qaza_adjustments').delete().eq('id', id);
    if (error) toast.error(handleSupabaseError(error, 'remove adjustment'));
    else load();
  }

  if (loading) return null;

  const totalInitialEstimate = estimates.reduce((s, e) => s + e.estimated_outstanding, 0);

  return (
    <div className="space-y-8">
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-noor-ink-secondary">
          Worship / Prayer Records
        </p>
        <PageHeader
          title="Qaza Salah"
          subtitle="Estimates are approximations — never silent facts. Adjust freely."
          action={
            <Button onClick={() => setShowCalc(!showCalc)} variant={showCalc ? 'outline' : 'gold'}>
              {showCalc ? 'Close calculator' : 'Calculate estimates'}
            </Button>
          }
        />
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-noor-ink-secondary">
            Estimated remaining
          </p>
          <p className="mt-2 font-fraunces text-3xl font-bold text-noor-ink-primary">
            {totalRemaining.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-noor-ink-secondary">Across 5 obligatory prayers</p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-noor-ink-secondary">
            Verified completions
          </p>
          <p className="mt-2 font-fraunces text-3xl font-bold text-noor-olive-dark">
            {totalCompleted.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-noor-ink-secondary">Logged Qaza prayers</p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-noor-ink-secondary">
            Initial estimate
          </p>
          <p className="mt-2 font-fraunces text-3xl font-bold text-noor-ink-primary">
            {totalInitialEstimate.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-noor-ink-secondary">
            {totalRemaining + totalCompleted > 0
              ? `${Math.round((totalCompleted / (totalRemaining + totalCompleted)) * 100)}% completed`
              : 'Set up calculator to begin'}
          </p>
        </Card>
      </div>

      {/* Calculator */}
      {showCalc && (
        <Card className="border-noor-olive bg-noor-surface">
          <SectionTitle>Historical Qaza Calculator</SectionTitle>
          <div className="space-y-5">
            <div>
              <Input
                label="When did obligatory Salah begin for you?"
                type="date"
                value={form.start_date}
                onChange={(v) => {
                  setForm({ ...form, start_date: v });
                  setConfirmZeroEstimate(false);
                }}
              />
              <p className="mt-1.5 text-xs text-noor-ink-secondary">
                Choose the date from which prayers became obligatory for you (must be before today).
              </p>
            </div>
            <div className="space-y-3">
              <p className="text-sm font-medium text-noor-ink-secondary">
                How many days per week was each prayer typically missed?
              </p>
              {OBLIGATORY_PRAYERS.map((p) => (
                <div key={p} className="flex items-center gap-3">
                  <label className="group/chk flex w-28 cursor-pointer items-center gap-2.5 text-sm text-noor-ink-primary">
                    <input
                      type="checkbox"
                      checked={form.perPrayer[p].enabled}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          perPrayer: { ...form.perPrayer, [p]: { ...form.perPrayer[p], enabled: e.target.checked } },
                        })
                      }
                      className="sr-only peer"
                    />
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border border-noor-border bg-noor-card text-noor-ink-primary transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] peer-checked:border-noor-olive-dark peer-checked:bg-noor-olive peer-focus-visible:ring-2 peer-focus-visible:ring-noor-olive group-active/chk:scale-90">
                      <svg
                        width="11"
                        height="11"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        className={`transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          form.perPrayer[p].enabled ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                        }`}
                      >
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    </span>
                    <span>{PRAYER_LABELS[p]}</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={7}
                    value={form.perPrayer[p].freq}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        perPrayer: { ...form.perPrayer, [p]: { ...form.perPrayer[p], freq: Number(e.target.value) } },
                      })
                    }
                    className="flex-1 accent-noor-olive-dark"
                  />
                  <span className="w-24 text-right text-xs text-noor-ink-secondary">
                    {form.perPrayer[p].freq}/week
                  </span>
                </div>
              ))}
            </div>
            <label className="group/chk flex cursor-pointer items-center gap-2.5 text-sm text-noor-ink-primary">
              <input
                type="checkbox"
                checked={form.ramadan_excluded}
                onChange={(e) => setForm({ ...form, ramadan_excluded: e.target.checked })}
                className="sr-only peer"
              />
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border border-noor-border bg-noor-card text-noor-ink-primary transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] peer-checked:border-noor-olive-dark peer-checked:bg-noor-olive peer-focus-visible:ring-2 peer-focus-visible:ring-noor-olive group-active/chk:scale-90">
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  className={`transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    form.ramadan_excluded ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                  }`}
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </span>
              <span>Exclude Ramadan days from the estimate</span>
            </label>
            {previewResult && (
              <div className="rounded-xl border border-noor-border bg-noor-card p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-noor-ink-secondary">
                  Preview totals to be saved
                </p>
                <div className="grid grid-cols-5 gap-2 text-center">
                  {previewResult.perPrayer.map((r) => (
                    <div key={r.prayer}>
                      <p className="text-[11px] capitalize text-noor-ink-secondary">{PRAYER_LABELS[r.prayer]}</p>
                      <p className="text-sm font-bold text-noor-ink-primary">{r.missedEstimate.toLocaleString()}</p>
                    </div>
                  ))}
                </div>
                {previewTotal === 0 && (
                  <label className="group/chk mt-3 flex cursor-pointer items-start gap-2.5 rounded-lg border border-noor-warning/40 bg-noor-warning/10 p-3 text-xs text-noor-ink-primary">
                    <input
                      type="checkbox"
                      checked={confirmZeroEstimate}
                      onChange={(e) => setConfirmZeroEstimate(e.target.checked)}
                      className="sr-only peer"
                    />
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border border-noor-border bg-noor-card text-noor-ink-primary transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] peer-checked:border-noor-olive-dark peer-checked:bg-noor-olive peer-focus-visible:ring-2 peer-focus-visible:ring-noor-olive group-active/chk:scale-90">
                      <svg
                        width="11"
                        height="11"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        className={`transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          confirmZeroEstimate ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                        }`}
                      >
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    </span>
                    <span>
                      The calculated total is 0 prayers. Check this box to confirm you want to save an all-zero estimate.
                    </span>
                  </label>
                )}
              </div>
            )}
            <Button onClick={saveEstimate} fullWidth>Save estimate</Button>
            <p className="text-xs leading-relaxed text-noor-ink-secondary">
              These figures are personal estimates based on your own history. For religious rulings
              about making up missed prayers, please consult a qualified scholar.
            </p>
          </div>
        </Card>
      )}

      {/* Prayer breakdown */}
      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-noor-border px-5 py-4">
          <div>
            <h2 className="font-fraunces text-lg font-semibold text-noor-ink-primary">Prayer breakdown</h2>
            <p className="text-xs text-noor-ink-secondary">Track remaining, completed, and manual adjustments per prayer</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowAdjust(true)}>
              <SlidersHorizontal className="h-3.5 w-3.5" /> Manual adjustment
            </Button>
            <Button size="sm" onClick={openCompletionModal}>
              Record completion
            </Button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-noor-border bg-noor-surface text-[11px] font-semibold uppercase tracking-[0.08em] text-noor-ink-secondary">
                <th className="px-5 py-3">Prayer</th>
                <th className="px-4 py-3 text-right">Estimated</th>
                <th className="px-4 py-3 text-right">Adjustments</th>
                <th className="px-4 py-3 text-right">Completed</th>
                <th className="px-4 py-3 text-right">Remaining</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-noor-border/70">
              {rows.map(({ prayer, estimate, completed, adjusted, remaining }) => (
                <tr key={prayer} className="transition-colors hover:bg-noor-surface/60">
                  <td className="px-5 py-3.5 font-semibold text-noor-ink-primary">{PRAYER_LABELS[prayer]}</td>
                  <td className="px-4 py-3.5 text-right text-noor-ink-secondary">
                    {estimate ? estimate.estimated_outstanding.toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-3.5 text-right text-noor-ink-secondary">
                    {adjusted !== 0 ? (adjusted > 0 ? `+${adjusted}` : adjusted) : '0'}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Badge tone={completed > 0 ? 'success' : 'neutral'}>{completed.toLocaleString()}</Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right font-fraunces text-base font-bold text-noor-ink-primary">
                    {remaining.toLocaleString()}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setCompletePrayer(prayer);
                        setCompleteCount('1');
                        setCompletionKey(generateIdempotencyKey());
                      }}
                    >
                      + Log
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Record completion modal */}
      {completePrayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-noor-ink-primary/45 backdrop-blur-sm"
            onClick={() => {
              if (!submittingCompletion) {
                setCompletePrayer(null);
                setCompletionKey(null);
              }
            }}
          />
          <div className="relative w-full max-w-sm rounded-2xl border border-noor-border bg-noor-card p-6 shadow-xl">
            <h3 className="mb-4 font-fraunces text-lg font-semibold text-noor-ink-primary">Record Qaza completion</h3>
            <div className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-noor-ink-secondary">Prayer</span>
                <select
                  value={completePrayer}
                  onChange={(e) => setCompletePrayer(e.target.value as PrayerName)}
                  className="w-full rounded-xl border border-noor-border bg-noor-input px-4 py-2.5 text-noor-ink-primary focus:border-noor-olive-dark focus:outline-none"
                >
                  {OBLIGATORY_PRAYERS.map((p) => (
                    <option key={p} value={p}>{PRAYER_LABELS[p]}</option>
                  ))}
                </select>
              </label>
              <Input label="How many prayers?" type="number" min={1} max={50} value={completeCount} onChange={setCompleteCount} />
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  fullWidth
                  disabled={submittingCompletion}
                  onClick={() => {
                    setCompletePrayer(null);
                    setCompletionKey(null);
                  }}
                >
                  Cancel
                </Button>
                <Button fullWidth disabled={submittingCompletion} onClick={addCompletion}>
                  {submittingCompletion ? 'Saving…' : 'Save'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual adjustment modal */}
      <Modal open={showAdjust} onClose={() => !submittingAdjust && setShowAdjust(false)} title="Manual Qaza adjustment">
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-noor-ink-secondary">Prayer</span>
            <select
              value={adjustPrayer}
              onChange={(e) => setAdjustPrayer(e.target.value as PrayerName)}
              className="w-full rounded-xl border border-noor-border bg-noor-input px-4 py-2.5 text-noor-ink-primary focus:border-noor-olive-dark focus:outline-none"
            >
              {OBLIGATORY_PRAYERS.map((p) => (
                <option key={p} value={p}>{PRAYER_LABELS[p]}</option>
              ))}
            </select>
          </label>
          <Input
            label="Adjustment (+/-)"
            type="number"
            value={adjustDelta}
            onChange={setAdjustDelta}
            placeholder="e.g. -10 or 25"
          />
          <Input
            label="Reason"
            value={adjustReason}
            onChange={setAdjustReason}
            placeholder="e.g. Travel days or revised estimate"
          />
          <Button fullWidth disabled={submittingAdjust} onClick={addAdjustment}>
            {submittingAdjust ? 'Saving…' : 'Save adjustment'}
          </Button>
        </div>
      </Modal>

      {/* History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <SectionTitle>Recent completions</SectionTitle>
          {completions.length === 0 ? (
            <EmptyState title="No completions recorded yet" subtitle="Record your first Qaza prayer above." />
          ) : (
            <div className="space-y-2">
              {[...completions]
                .sort((a, b) => b.completed_on.localeCompare(a.completed_on))
                .slice(0, 20)
                .map((c) => {
                  const qty = typeof c.count === 'number' && c.count > 0 ? c.count : 1;
                  return (
                    <Card key={c.id} className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <Badge tone="gold">
                          {PRAYER_LABELS[c.prayer]}
                          {qty > 1 ? ` ×${qty}` : ''}
                        </Badge>
                        <span className="text-sm text-noor-ink-secondary">{c.completed_on}</span>
                      </div>
                      <button
                        onClick={() => undoCompletion(c.id)}
                        className="text-xs font-medium text-noor-error transition-colors hover:underline"
                      >
                        Undo
                      </button>
                    </Card>
                  );
                })}
            </div>
          )}
        </div>

        <div>
          <SectionTitle>Manual adjustments</SectionTitle>
          {adjustments.length === 0 ? (
            <EmptyState title="No manual adjustments" subtitle="Use Manual adjustment above if you need to revise an estimate." />
          ) : (
            <div className="space-y-2">
              {adjustments.slice(0, 15).map((a) => (
                <Card key={a.id} className="flex items-center justify-between py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Badge tone={a.delta >= 0 ? 'warning' : 'success'}>
                      {PRAYER_LABELS[a.prayer]} {a.delta > 0 ? `+${a.delta}` : a.delta}
                    </Badge>
                    <span className="truncate text-sm text-noor-ink-secondary">{a.reason}</span>
                  </div>
                  <button
                    onClick={() => removeAdjustment(a.id)}
                    className="ml-3 shrink-0 text-noor-ink-secondary/60 transition-colors hover:text-noor-error"
                    aria-label="Remove adjustment"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
