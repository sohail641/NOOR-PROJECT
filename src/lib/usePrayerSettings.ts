import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { useAuth } from './auth';
import type { PrayerSettings } from './types';
import { DEFAULT_PRAYER_COORDS, getDeviceTimeZone } from './prayer';
import { isValidCoordinates } from './validation';

export function resolveEffectiveSettings(row: Partial<PrayerSettings> | null | undefined): PrayerSettings {
  const deviceTz = getDeviceTimeZone();
  return {
    latitude: typeof row?.latitude === 'number' ? row.latitude : DEFAULT_PRAYER_COORDS.latitude,
    longitude: typeof row?.longitude === 'number' ? row.longitude : DEFAULT_PRAYER_COORDS.longitude,
    calculation_method:
      typeof row?.calculation_method === 'number'
        ? row.calculation_method
        : DEFAULT_PRAYER_COORDS.calculation_method,
    asr_madhab: row?.asr_madhab === 'hanafi' ? 'hanafi' : 'standard',
    timezone: row?.timezone && row.timezone.trim() ? row.timezone : deviceTz,
  };
}

export function usePrayerSettings() {
  const { session } = useAuth();
  const [settings, setSettings] = useState<PrayerSettings>(() => resolveEffectiveSettings(null));
  const [hasSavedLocation, setHasSavedLocation] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!session) return;
    let active = true;
    supabase
      .from('prayer_settings')
      .select('*')
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        setHasSavedLocation(Boolean(data && isValidCoordinates(data.latitude, data.longitude)));
        setSettings(resolveEffectiveSettings(data));
        setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [session]);

  return { settings, hasSavedLocation, loaded };
}
