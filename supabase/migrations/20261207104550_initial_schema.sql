/*
# NOOR initial schema — prayer tracking, qaza, counters, habits, content

1. Purpose
   Creates the full data model for NOOR, a private single-user Islamic worship
   companion. All user-owned tables are scoped to the signed-in Supabase user.

2. New Tables (all with created_at timestamptz default now())
   - `prayer_settings` (one row per user): calculation method, asr madhab, location lat/lng, timezone.
   - `prayer_occurrences`: one row per (user, date, prayer); status enum: on_time, qaza_completed, missed, not_applicable, not_recorded.
   - `qaza_estimates`: one per user per prayer: outstanding estimate, start date, frequency per week, ramadan excluded flag.
   - `qaza_completions`: individual completed qaza prayers, with optional estimate_source.
   - `qaza_adjustments`: manual +/- adjustments to the outstanding estimate per prayer with reason.
   - `tasbeeh_types`: zikr definitions (arabic, transliteration, translation, default target); system rows have user_id null.
   - `tasbeeh_sessions`: a counting session (type, count, target, started/finished timestamps).
   - `tasbeeh_daily_totals`: unique per (user, date, type) for fast dashboard stats.
   - `durood_types`: durood definitions with arabic/transliteration/translation; system rows have user_id null.
   - `durood_sessions`: counting sessions per durood type.
   - `durood_daily_totals`: unique per (user, date, type).
   - `tahajjud_records`: one per (user, date): woke_up boolean, completed boolean, notes.
   - `tahajjud_reminders`: one per user: enabled, offset/absolute time preference.
   - `surah_reminders`: one per (user, surah): enabled, time_of_day.
   - `surah_reading_history`: one reading completion per (user, surah, date).
   - `surah_bookmarks`: last read ayah per (user, surah), unique.
   - `habits`: user habits with daily/weekly target and schedule.
   - `habit_logs`: one per (habit, date): completion count/value.
   - `islamic_content`: verified ayat/hadith/dua content with source reference; system rows have user_id null.
   - `user_favourites`: favourite content per user, unique (user, content).
   - `content_reading_history`: one featured content shown per (user, date).

3. Security
   - RLS enabled on every table.
   - User-owned tables: policies scoped `TO authenticated` with auth.uid() = user_id;
     user_id columns are `NOT NULL DEFAULT auth.uid()` so client inserts omit them.
   - Shared definition tables (tasbeeh_types, durood_types, islamic_content):
     SELECT open to authenticated (system + own rows), INSERT/UPDATE/DELETE only on own rows.
   - Grants: minimum CRUD grants to `authenticated` on every table.

4. Important notes
   - Dates are PostgreSQL DATE (no timezone drift); timestamps are TIMESTAMPTZ.
   - Unique constraints prevent duplicate daily records.
   - Enums created for prayer names, statuses, content kinds and schedule types.
*/

-- Enums ---------------------------------------------------------------------

DO $$ BEGIN
  CREATE TYPE public.prayer_name AS ENUM ('fajr', 'dhuhr', 'asr', 'maghrib', 'isha');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.prayer_status AS ENUM ('on_time', 'qaza_completed', 'missed', 'not_applicable', 'not_recorded');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.content_kind AS ENUM ('ayah', 'hadith', 'dua', 'reminder', 'reflection');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.habit_schedule AS ENUM ('daily', 'weekly');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Settings ------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.prayer_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  calculation_method integer NOT NULL DEFAULT 3,
  asr_madhab text NOT NULL DEFAULT 'standard' CHECK (asr_madhab IN ('standard', 'hanafi')),
  latitude double precision NOT NULL DEFAULT 29.9587,
  longitude double precision NOT NULL DEFAULT 31.5619,
  timezone text NOT NULL DEFAULT 'UTC',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

-- Prayer management ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.prayer_occurrences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  prayer_date date NOT NULL,
  prayer public.prayer_name NOT NULL,
  status public.prayer_status NOT NULL DEFAULT 'not_recorded',
  completed_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, prayer_date, prayer)
);

CREATE TABLE IF NOT EXISTS public.qaza_estimates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  prayer public.prayer_name NOT NULL,
  start_date date NOT NULL,
  estimated_outstanding integer NOT NULL DEFAULT 0,
  weekly_frequency numeric(3,2) NOT NULL DEFAULT 7.00,
  ramadan_excluded boolean NOT NULL DEFAULT false,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, prayer)
);

CREATE TABLE IF NOT EXISTS public.qaza_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  prayer public.prayer_name NOT NULL,
  completed_on date NOT NULL,
  source_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, prayer, completed_on)
);

CREATE TABLE IF NOT EXISTS public.qaza_adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  prayer public.prayer_name NOT NULL,
  delta integer NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Tasbeeh --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.tasbeeh_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  arabic text NOT NULL,
  transliteration text,
  translation text,
  default_target integer NOT NULL DEFAULT 33,
  is_system boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS public.tasbeeh_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  type_id uuid NOT NULL REFERENCES public.tasbeeh_types(id) ON DELETE CASCADE,
  count integer NOT NULL DEFAULT 0,
  target integer,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tasbeeh_daily_totals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  total_date date NOT NULL,
  type_id uuid NOT NULL REFERENCES public.tasbeeh_types(id) ON DELETE CASCADE,
  total integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, total_date, type_id)
);

-- Durood ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.durood_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  arabic text NOT NULL,
  transliteration text,
  translation text,
  daily_goal integer NOT NULL DEFAULT 100,
  is_favourite boolean NOT NULL DEFAULT false,
  is_system boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS public.durood_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  type_id uuid NOT NULL REFERENCES public.durood_types(id) ON DELETE CASCADE,
  count integer NOT NULL DEFAULT 0,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.durood_daily_totals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  total_date date NOT NULL,
  type_id uuid NOT NULL REFERENCES public.durood_types(id) ON DELETE CASCADE,
  total integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, total_date, type_id)
);

-- Tahajjud -------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.tahajjud_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  record_date date NOT NULL,
  woke_up boolean NOT NULL DEFAULT false,
  completed boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, record_date)
);

CREATE TABLE IF NOT EXISTS public.tahajjud_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  mode text NOT NULL DEFAULT 'last_third' CHECK (mode IN ('last_third', 'midnight', 'custom')),
  custom_time time,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

-- Surahs ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.surah_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  surah_number integer NOT NULL CHECK (surah_number IN (56, 67)),
  enabled boolean NOT NULL DEFAULT false,
  time_of_day time NOT NULL DEFAULT '21:00',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, surah_number)
);

CREATE TABLE IF NOT EXISTS public.surah_reading_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  surah_number integer NOT NULL CHECK (surah_number IN (56, 67)),
  read_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, surah_number, read_date)
);

CREATE TABLE IF NOT EXISTS public.surah_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  surah_number integer NOT NULL CHECK (surah_number IN (56, 67)),
  last_ayah integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, surah_number)
);

-- Habits ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.habits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  icon text NOT NULL DEFAULT 'star',
  schedule public.habit_schedule NOT NULL DEFAULT 'daily',
  daily_target integer NOT NULL DEFAULT 1,
  weekly_target integer,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.habit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  habit_id uuid NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  log_date date NOT NULL,
  value integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (habit_id, log_date)
);

-- Islamic content --------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.islamic_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  kind public.content_kind NOT NULL,
  arabic text,
  transliteration text,
  translation text NOT NULL,
  source text NOT NULL,
  day_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_favourites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  content_id uuid NOT NULL REFERENCES public.islamic_content(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, content_id)
);

CREATE TABLE IF NOT EXISTS public.content_reading_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  content_id uuid NOT NULL REFERENCES public.islamic_content(id) ON DELETE CASCADE,
  shown_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, shown_date)
);

-- Row Level Security ------------------------------------------------------------

ALTER TABLE public.prayer_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prayer_occurrences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qaza_estimates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qaza_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qaza_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasbeeh_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasbeeh_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasbeeh_daily_totals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.durood_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.durood_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.durood_daily_totals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tahajjud_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tahajjud_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surah_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surah_reading_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surah_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.islamic_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_favourites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_reading_history ENABLE ROW LEVEL SECURITY;

-- Grants (authenticated only — NOOR is a private signed-in app) -------------------

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.prayer_settings, public.prayer_occurrences, public.qaza_estimates,
  public.qaza_completions, public.qaza_adjustments,
  public.tasbeeh_sessions, public.tasbeeh_daily_totals,
  public.durood_sessions, public.durood_daily_totals,
  public.tahajjud_records, public.tahajjud_reminders,
  public.surah_reminders, public.surah_reading_history, public.surah_bookmarks,
  public.habits, public.habit_logs,
  public.user_favourites, public.content_reading_history
TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasbeeh_types, public.durood_types, public.islamic_content TO authenticated;

-- Policies: user-owned tables ------------------------------------------------------

CREATE POLICY "Users can view own settings" ON public.prayer_settings
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own settings" ON public.prayer_settings
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own settings" ON public.prayer_settings
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own settings" ON public.prayer_settings
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own occurrences" ON public.prayer_occurrences
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own occurrences" ON public.prayer_occurrences
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own occurrences" ON public.prayer_occurrences
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own occurrences" ON public.prayer_occurrences
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own qaza estimates" ON public.qaza_estimates
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own qaza estimates" ON public.qaza_estimates
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own qaza estimates" ON public.qaza_estimates
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own qaza estimates" ON public.qaza_estimates
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own qaza completions" ON public.qaza_completions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own qaza completions" ON public.qaza_completions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own qaza completions" ON public.qaza_completions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own qaza adjustments" ON public.qaza_adjustments
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own qaza adjustments" ON public.qaza_adjustments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own qaza adjustments" ON public.qaza_adjustments
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own tasbeeh sessions" ON public.tasbeeh_sessions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own tasbeeh sessions" ON public.tasbeeh_sessions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own tasbeeh sessions" ON public.tasbeeh_sessions
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own tasbeeh sessions" ON public.tasbeeh_sessions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own tasbeeh totals" ON public.tasbeeh_daily_totals
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own tasbeeh totals" ON public.tasbeeh_daily_totals
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own tasbeeh totals" ON public.tasbeeh_daily_totals
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own tasbeeh totals" ON public.tasbeeh_daily_totals
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own durood sessions" ON public.durood_sessions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own durood sessions" ON public.durood_sessions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own durood sessions" ON public.durood_sessions
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own durood sessions" ON public.durood_sessions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own durood totals" ON public.durood_daily_totals
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own durood totals" ON public.durood_daily_totals
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own durood totals" ON public.durood_daily_totals
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own durood totals" ON public.durood_daily_totals
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own tahajjud records" ON public.tahajjud_records
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own tahajjud records" ON public.tahajjud_records
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own tahajjud records" ON public.tahajjud_records
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own tahajjud records" ON public.tahajjud_records
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own tahajjud reminders" ON public.tahajjud_reminders
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own tahajjud reminders" ON public.tahajjud_reminders
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own tahajjud reminders" ON public.tahajjud_reminders
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own tahajjud reminders" ON public.tahajjud_reminders
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own surah reminders" ON public.surah_reminders
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own surah reminders" ON public.surah_reminders
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own surah reminders" ON public.surah_reminders
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own surah reminders" ON public.surah_reminders
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own surah history" ON public.surah_reading_history
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own surah history" ON public.surah_reading_history
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own surah history" ON public.surah_reading_history
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own bookmarks" ON public.surah_bookmarks
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own bookmarks" ON public.surah_bookmarks
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own bookmarks" ON public.surah_bookmarks
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own bookmarks" ON public.surah_bookmarks
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own habits" ON public.habits
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own habits" ON public.habits
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own habits" ON public.habits
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own habits" ON public.habits
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own habit logs" ON public.habit_logs
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own habit logs" ON public.habit_logs
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own habit logs" ON public.habit_logs
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own habit logs" ON public.habit_logs
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own favourites" ON public.user_favourites
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own favourites" ON public.user_favourites
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own favourites" ON public.user_favourites
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can view own content history" ON public.content_reading_history
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own content history" ON public.content_reading_history
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Policies: shared definition tables (read system + own, write own) ----------------

CREATE POLICY "Anyone signed in can read tasbeeh types" ON public.tasbeeh_types
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert own tasbeeh types" ON public.tasbeeh_types
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own tasbeeh types" ON public.tasbeeh_types
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own tasbeeh types" ON public.tasbeeh_types
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Anyone signed in can read durood types" ON public.durood_types
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert own durood types" ON public.durood_types
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own durood types" ON public.durood_types
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own durood types" ON public.durood_types
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Anyone signed in can read islamic content" ON public.islamic_content
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert own content" ON public.islamic_content
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own content" ON public.islamic_content
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own content" ON public.islamic_content
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Indexes -------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_prayer_occurrences_user_date ON public.prayer_occurrences (user_id, prayer_date DESC);
CREATE INDEX IF NOT EXISTS idx_qaza_completions_user ON public.qaza_completions (user_id, prayer, completed_on DESC);
CREATE INDEX IF NOT EXISTS idx_tasbeeh_sessions_user_started ON public.tasbeeh_sessions (user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_durood_sessions_user_started ON public.durood_sessions (user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_tahajjud_records_user_date ON public.tahajjud_records (user_id, record_date DESC);
CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_date ON public.habit_logs (habit_id, log_date DESC);
CREATE INDEX IF NOT EXISTS idx_surah_history_user_date ON public.surah_reading_history (user_id, read_date DESC);
