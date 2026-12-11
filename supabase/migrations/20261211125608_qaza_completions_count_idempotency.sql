/*
# NOOR — Qaza Completions Option C (Event Records with Count & Idempotency)

1. Purpose
   - Allows recording multiple Qaza completions per prayer per day (both batch
     submissions like "5 Fajr" and multiple sessions on the same calendar date).
   - Preserves every existing historical row in `public.qaza_completions` with
     `count = 1`.
   - Adds per-user `idempotency_key` uniqueness to guard against accidental
     duplicate submissions without blocking intentional same-day entries.

2. Changes
   - `public.qaza_completions.count`: `integer NOT NULL DEFAULT 1 CHECK (count > 0)`
   - `public.qaza_completions.idempotency_key`: `uuid` (nullable for legacy rows)
   - Drop `qaza_completions_user_id_prayer_completed_on_key`
   - Add `UNIQUE (user_id, idempotency_key)`

3. Security
   - Existing RLS policies on `public.qaza_completions` (`auth.uid() = user_id`
     for SELECT, INSERT, DELETE) remain unchanged.
*/

ALTER TABLE public.qaza_completions
  ADD COLUMN IF NOT EXISTS count integer NOT NULL DEFAULT 1;

DO $$ BEGIN
  ALTER TABLE public.qaza_completions
    ADD CONSTRAINT qaza_completions_count_positive CHECK (count > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.qaza_completions
  DROP CONSTRAINT IF EXISTS qaza_completions_user_id_prayer_completed_on_key;

ALTER TABLE public.qaza_completions
  ADD COLUMN IF NOT EXISTS idempotency_key uuid;

DO $$ BEGIN
  ALTER TABLE public.qaza_completions
    ADD CONSTRAINT qaza_completions_user_id_idempotency_key_key
    UNIQUE (user_id, idempotency_key);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
