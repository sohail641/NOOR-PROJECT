/*
# NOOR — Add Missing Indexes & Drop Redundant Index

Adds missing user_id and date-range indexes identified in docs/SCHEMA_REVIEW.md,
and drops the redundant idx_user_durood_favourites_user index (already covered by
UNIQUE (user_id, durood_type_id)).
*/

CREATE INDEX IF NOT EXISTS idx_qaza_adjustments_user_created
  ON public.qaza_adjustments (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_qaza_completions_user_date
  ON public.qaza_completions (user_id, completed_on DESC);

CREATE INDEX IF NOT EXISTS idx_habits_user_sort
  ON public.habits (user_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_habit_logs_user_date
  ON public.habit_logs (user_id, log_date DESC);

CREATE INDEX IF NOT EXISTS idx_islamic_content_day_index
  ON public.islamic_content (day_index);

-- Covered by UNIQUE (user_id, durood_type_id)
DROP INDEX IF EXISTS public.idx_user_durood_favourites_user;
