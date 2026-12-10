import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Download, LogOut, MapPin, Calculator } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { toLocalDateStr } from '@/lib/date';
import { Button, Card, PageHeader, SectionTitle, Input } from '@/components/ui';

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
    latitude: '29.9587',
    longitude: '31.5619',
    calculation_method: '3',
    asr_madhab: 'standard',
  });
  const [exporting, setExporting] = useState(false);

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
      }
    });
  }, [session]);

  async function saveLocation() {
    const { error } = await supabase.from('prayer_settings').upsert(
      {
        latitude: Number(settings.latitude) || 0,
        longitude: Number(settings.longitude) || 0,
        calculation_method: Number(settings.calculation_method) || 3,
        asr_madhab: settings.asr_madhab,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    );
    if (error) toast.error('Could not save settings');
    else toast.success('Settings saved');
  }

  async function exportData() {
    setExporting(true);
    try {
      const [occ, qazaC, tasbeeh, durood, tahajjud, habits, habitLogs, surahHistory] = await Promise.all([
        supabase.from('prayer_occurrences').select('*'),
        supabase.from('qaza_completions').select('*'),
        supabase.from('tasbeeh_daily_totals').select('*'),
        supabase.from('durood_daily_totals').select('*'),
        supabase.from('tahajjud_records').select('*'),
        supabase.from('habits').select('*'),
        supabase.from('habit_logs').select('*'),
        supabase.from('surah_reading_history').select('*'),
      ]);

      const backup = {
        exported_at: new Date().toISOString(),
        prayer_occurrences: occ.data ?? [],
        qaza_completions: qazaC.data ?? [],
        tasbeeh_daily_totals: tasbeeh.data ?? [],
        durood_daily_totals: durood.data ?? [],
        tahajjud_records: tahajjud.data ?? [],
        habits: habits.data ?? [],
        habit_logs: habitLogs.data ?? [],
        surah_reading_history: surahHistory.data ?? [],
      };

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `noor-backup-${toLocalDateStr(new Date())}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Backup downloaded');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      <PageHeader title="Settings" subtitle="Location, prayer calculation and your data." />

      <SectionTitle>Prayer calculation</SectionTitle>
      <Card className="mb-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Latitude" type="number" value={settings.latitude} onChange={(v) => setSettings({ ...settings, latitude: v })} />
          <Input label="Longitude" type="number" value={settings.longitude} onChange={(v) => setSettings({ ...settings, longitude: v })} />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-noor-ink-secondary">Calculation method</span>
            <select
              value={settings.calculation_method}
              onChange={(e) => setSettings({ ...settings, calculation_method: e.target.value })}
              className="w-full rounded-xl border border-noor-border bg-noor-background px-4 py-2.5 text-sm text-noor-ink-primary focus:border-noor-gold/60 focus:outline-none"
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
              className="w-full rounded-xl border border-noor-border bg-noor-background px-4 py-2.5 text-sm text-noor-ink-primary focus:border-noor-gold/60 focus:outline-none"
            >
              <option value="standard">Standard (Shafi, Maliki, Hanbali)</option>
              <option value="hanafi">Hanafi</option>
            </select>
          </label>
        </div>
        <Button className="mt-5" onClick={saveLocation}>
          <MapPin className="h-4 w-4" /> Save location & method
        </Button>
        <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-noor-ink-secondary/70">
          <Calculator className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Prayer times are computed locally on your device using your coordinates — nothing about
          your location leaves your account.
        </p>
      </Card>

      <SectionTitle>Your data</SectionTitle>
      <Card className="mb-8">
        <p className="mb-4 text-sm text-noor-ink-secondary">
          Download everything NOOR holds — prayer records, Qaza completions, Tasbeeh, Durood,
          Tahajjud, habits and Surah history — as a single JSON file you keep.
        </p>
        <Button variant="outline" onClick={exportData} disabled={exporting}>
          <Download className="h-4 w-4" /> {exporting ? 'Preparing…' : 'Export my data'}
        </Button>
      </Card>

      <SectionTitle>Account</SectionTitle>
      <Card>
        <p className="mb-1 text-sm text-noor-ink-primary">{session?.user?.email}</p>
        <p className="mb-4 text-xs text-noor-ink-secondary">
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
    </div>
  );
}
