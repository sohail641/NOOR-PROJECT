export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PrayerStatus = 'on_time' | 'qaza_completed' | 'missed' | 'not_applicable' | 'not_recorded';

export interface PrayerOccurrence {
  id: string;
  user_id: string;
  prayer_date: string;
  prayer: PrayerName;
  status: PrayerStatus;
  completed_at: string | null;
  notes: string | null;
}

export interface QazaEstimate {
  id: string;
  prayer: PrayerName;
  start_date: string;
  estimated_outstanding: number;
  weekly_frequency: number;
  ramadan_excluded: boolean;
}

export interface QazaCompletion {
  id: string;
  prayer: PrayerName;
  completed_on: string;
  source_date: string | null;
  count?: number;
  idempotency_key?: string | null;
}

export interface QazaAdjustment {
  id: string;
  prayer: PrayerName;
  delta: number;
  reason: string;
  created_at: string;
}

export interface PrayerSettings {
  id?: string;
  user_id?: string;
  calculation_method: number;
  asr_madhab: 'standard' | 'hanafi';
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface TasbeehType {
  id: string;
  user_id: string | null;
  name: string;
  arabic: string | null;
  transliteration: string | null;
  translation: string | null;
  default_target: number;
  is_system: boolean;
  archived_at?: string | null;
}

export interface TasbeehDailyTotal {
  id: string;
  total_date: string;
  type_id: string;
  total: number;
}

export interface DuroodType {
  id: string;
  user_id: string | null;
  name: string;
  arabic: string | null;
  transliteration: string | null;
  translation: string | null;
  daily_goal: number;
  is_favourite: boolean;
  is_system: boolean;
  archived_at?: string | null;
}

export interface DuroodDailyTotal {
  id: string;
  total_date: string;
  type_id: string;
  total: number;
}

export interface TahajjudRecord {
  id: string;
  record_date: string;
  woke_up: boolean;
  completed: boolean;
  notes: string | null;
}

export interface TahajjudReminder {
  id: string;
  enabled: boolean;
  mode: 'last_third' | 'midnight' | 'custom';
  custom_time: string | null;
}

export interface SurahReminder {
  id: string;
  surah_number: 56 | 67;
  enabled: boolean;
  time_of_day: string;
}

export interface SurahReadingEntry {
  id: string;
  surah_number: 56 | 67;
  read_date: string;
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  schedule: 'daily' | 'weekly';
  daily_target: number;
  weekly_target: number | null;
  is_active: boolean;
  sort_order: number;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  log_date: string;
  value: number;
}

export interface IslamicContent {
  id: string;
  user_id: string | null;
  kind: 'ayah' | 'hadith' | 'dua' | 'reminder' | 'reflection';
  arabic: string | null;
  transliteration: string | null;
  translation: string;
  source: string;
  day_index: number;
}

export const PRAYER_LABELS: Record<PrayerName, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

export const STATUS_LABELS: Record<PrayerStatus, string> = {
  on_time: 'On time',
  qaza_completed: 'Qaza completed',
  missed: 'Missed / pending',
  not_applicable: 'Not applicable',
  not_recorded: 'Not recorded',
};
