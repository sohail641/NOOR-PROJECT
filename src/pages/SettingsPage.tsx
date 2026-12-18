import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Download, LogOut, MapPin, Calculator } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { toLocalDateStr } from '@/lib/date';
import { buildBackupPayload, type NoorBackupPayload } from '@/lib/backup';
import { handleSupabaseError } from '@/lib/errors';
import {
  LOCATION_HELPER_TEXT,
  formatLocationSummary,
  validateCoordinates,
} from '@/lib/validation';
import { Button, Card, PageHeader, SectionTitle, Input, Badge } from '@/components/ui';

interface SettingsState {
  latitude: string;
  longitude: string;
  calculation_method: string;
  asr_madhab: 'standard' | 'hanafi';
}

export function SettingsPage() {
  const { session, signOut } = useAuth();
  const navigate = useNavigate();
  const [settings, setSettings] = useState<SettingsState>({
    latitude: '',
    longitude: '',
    calculation_method: '3',
    asr_madhab: 'standard',
  });
  const [savedLocation, setSavedLocation] = useState<{
    latitude: number;
    longitude: number;
    timezone: string;
  } | null>(null);
  const [exporting, setExporting] = useState(false);
  const [lastBackup, setLastBackup] = useState<NoorBackupPayload['metadata'] | null>(null);

  useEffect(() => {
    if (!session) return;
    supabase.from('prayer_settings').select('*').maybeSingle().then(({ data }) => {
      if (data) {
        setSettings({
          latitude: String(data.latitude),
          longitude: String(data.longitude),
          calculation_method: String(data.calculation_method),
          asr_madhab: data.asr_madhab,
        });
        setSavedLocation({
          latitude: data.latitude,
          longitude: data.longitude,
          timezone: data.timezone,
        });
      }
    });
  }, [session]);

  async function saveLocation() {
    const check = validateCoordinates(settings.latitude, settings.longitude);
    if (!check.ok) {
      toast.error(check.error);
      return;
    }

    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const { error } = await supabase.from('prayer_settings').upsert(
      {
        latitude: check.latitude,
        longitude: check.longitude,
        calculation_method: Number(settings.calculation_method) || 3,
        asr_madhab: settings.asr_madhab,
        timezone,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    );
    if (error) toast.error(handleSupabaseError(error, 'save settings'));
    else {
      setSavedLocation({
        latitude: check.latitude,
        longitude: check.longitude,
        timezone,
      });
      toast.success('Settings saved');
    }
  }

  async function exportData() {
    setExporting(true);
    try {
      const backup = await buildBackupPayload(async (table, from, to, orderBy) => {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .order(orderBy.column, { ascending: orderBy.ascending })
          .range(from, to);
        return {
          data: data ?? null,
          error: error ? { message: error.message } : null,
        };
      });

      setLastBackup(backup.metadata);

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `noor-backup-${toLocalDateStr(new Date())}.json`;
      a.click();
      URL.revokeObjectURL(url);

      if (backup.metadata.skipped_tables.length > 0) {
        toast.warning(`Backup downloaded (${backup.metadata.skipped_tables.length} table(s) skipped)`);
      } else {
        toast.success('Backup downloaded');
      }
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-noor-ink-secondary">
          Preferences / Private Workspace
        </p>
        <PageHeader title="Settings" subtitle="Manage prayer calculations, reminders, and the records you keep." />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <SectionTitle>Location and prayer calculations</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Latitude" type="text" value={settings.latitude} onChange={(v) => setSettings({ ...settings, latitude: v })} />
            <Input label="Longitude" type="text" value={settings.longitude} onChange={(v) => setSettings({ ...settings, longitude: v })} />
          </div>
          <p className="mt-2 text-xs text-noor-ink-secondary">{LOCATION_HELPER_TEXT}</p>
          {savedLocation && (
            <p className="mt-2 inline-flex rounded-lg bg-noor-olive-soft px-2.5 py-1 text-xs font-medium text-noor-olive-dark">
              {formatLocationSummary(
                savedLocation.latitude,
                savedLocation.longitude,
                savedLocation.timezone,
              )}
            </p>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-noor-ink-secondary">Calculation method</span>
              <select
                value={settings.calculation_method}
                onChange={(e) => setSettings({ ...settings, calculation_method: e.target.value })}
                className="w-full rounded-xl border border-noor-border bg-noor-input px-4 py-2.5 text-sm text-noor-ink-primary focus:border-noor-olive-dark focus:outline-none"
              >
                <option value="3">Muslim World League</option>
                <option value="2">Egyptian General Authority</option>
                <option value="4">Umm al-Qura</option>
                <option value="5">Islamic Society of North America</option>
                <option value="1">Karachi</option>
                <option value="14">Singapore</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-noor-ink-secondary">Asr juristic method</span>
              <select
                value={settings.asr_madhab}
                onChange={(e) => setSettings({ ...settings, asr_madhab: e.target.value as 'standard' | 'hanafi' })}
                className="w-full rounded-xl border border-noor-border bg-noor-input px-4 py-2.5 text-sm text-noor-ink-primary focus:border-noor-olive-dark focus:outline-none"
              >
                <option value="standard">Standard (Shafi, Maliki, Hanbali)</option>
                <option value="hanafi">Hanafi</option>
              </select>
            </label>
          </div>
          <Button className="mt-5" onClick={saveLocation}>
            <MapPin className="h-4 w-4" /> Save location & method
          </Button>
          <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-noor-ink-secondary">
            <Calculator className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Prayer times are computed locally on your device using your coordinates — nothing about
            your location leaves your account.
          </p>
        </Card>

        <div className="space-y-6">
          <Card className="p-6">
            <SectionTitle>Account</SectionTitle>
            <p className="mb-1 text-sm font-semibold text-noor-ink-primary">{session?.user?.email}</p>
            <p className="mb-4 text-xs leading-relaxed text-noor-ink-secondary">
              NOOR is a private, single-user companion. Your records are protected and visible only to
              your account.
            </p>
            <Button
              variant="danger"
              onClick={async () => {
                await signOut();
                navigate('/auth');
              }}
            >
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </Card>

          <Card className="p-6">
            <SectionTitle>Data and privacy</SectionTitle>
            <p className="mb-4 text-sm text-noor-ink-secondary">
              Download everything NOOR holds — prayer settings and records, Qaza estimates, completions
              and adjustments, Tasbeeh, Durood, Tahajjud, habits, Surah history and favourites — as a
              single JSON file you keep.
            </p>
            <Button variant="outline" onClick={exportData} disabled={exporting}>
              <Download className="h-4 w-4" /> {exporting ? 'Preparing…' : 'Export my data'}
            </Button>

            {lastBackup && (
              <div className="mt-5 space-y-3 border-t border-noor-border/70 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-noor-ink-secondary">
                  Export summary ({Object.values(lastBackup.row_counts).reduce((a, b) => a + b, 0)} total rows)
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                  {Object.entries(lastBackup.row_counts).map(([table, count]) => {
                    const err = lastBackup.errors[table];
                    return (
                      <div key={table} className="flex items-center justify-between rounded-lg border border-noor-border/60 bg-noor-surface px-2.5 py-1.5">
                        <span className="truncate text-noor-ink-secondary" title={table}>{table}</span>
                        <Badge tone={err ? 'warning' : 'neutral'}>{err ? 'skipped' : count}</Badge>
                      </div>
                    );
                  })}
                </div>
                {lastBackup.skipped_tables.length > 0 && (
                  <div className="rounded-xl border border-noor-warning/30 bg-noor-warning/10 p-3 text-xs text-noor-warning">
                    <p className="font-semibold">Skipped tables:</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {lastBackup.skipped_tables.map((t) => (
                        <li key={t}>
                          <span className="font-mono">{t}</span>: {lastBackup.errors[t]}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
