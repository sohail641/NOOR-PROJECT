/*
# NOOR — Add Missing CHECK Constraints

Adds CHECK constraints for coordinates, non-negative/positive counts and targets,
non-zero adjustments with non-empty reasons, and session timestamp ordering.
*/

DO $$ BEGIN
  ALTER TABLE public.prayer_settings
    ADD CONSTRAINT prayer_settings_lat_lng_chk
    CHECK (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.qaza_estimates
    ADD CONSTRAINT qaza_estimates_nonneg_chk
    CHECK (estimated_outstanding >= 0 AND weekly_frequency >= 0 AND weekly_frequency <= 7);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.qaza_adjustments
    ADD CONSTRAINT qaza_adjustments_valid_chk
    CHECK (delta <> 0 AND length(trim(reason)) > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.tasbeeh_types
    ADD CONSTRAINT tasbeeh_types_target_positive_chk CHECK (default_target > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.tasbeeh_sessions
    ADD CONSTRAINT tasbeeh_sessions_valid_chk
    CHECK (count >= 0 AND (target IS NULL OR target > 0) AND (finished_at IS NULL OR finished_at >= started_at));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.tasbeeh_daily_totals
    ADD CONSTRAINT tasbeeh_daily_totals_nonneg_chk CHECK (total >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.durood_types
    ADD CONSTRAINT durood_types_goal_positive_chk CHECK (daily_goal > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.durood_sessions
    ADD CONSTRAINT durood_sessions_valid_chk
    CHECK (count >= 0 AND (finished_at IS NULL OR finished_at >= started_at));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.durood_daily_totals
    ADD CONSTRAINT durood_daily_totals_nonneg_chk CHECK (total >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.surah_bookmarks
    ADD CONSTRAINT surah_bookmarks_ayah_positive_chk CHECK (last_ayah >= 1);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.habits
    ADD CONSTRAINT habits_targets_positive_chk
    CHECK (daily_target > 0 AND (weekly_target IS NULL OR weekly_target > 0));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.habit_logs
    ADD CONSTRAINT habit_logs_value_nonneg_chk CHECK (value >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
