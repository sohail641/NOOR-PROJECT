/*
# NOOR — Per-User Durood Favourites

1. Purpose
   - Allows individual users to favourite both shared system Durood records
     (`durood_types.user_id IS NULL`) and their own custom Durood records
     without modifying global `durood_types` rows.
   - Keeps `durood_types.is_favourite` intact during Milestone 1 for rollback
     safety.

2. New Table
   - `public.user_durood_favourites`
     - `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
     - `user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE`
     - `durood_type_id uuid NOT NULL REFERENCES public.durood_types(id) ON DELETE CASCADE`
     - `created_at timestamptz NOT NULL DEFAULT now()`
     - `UNIQUE (user_id, durood_type_id)`

3. Security
   - RLS enabled.
   - SELECT, INSERT, DELETE policies scoped `TO authenticated` with `auth.uid() = user_id`.
   - Minimum grants (`SELECT, INSERT, DELETE`) to `authenticated`.

4. Data Backfill
   - Safely copies existing user-owned `durood_types.is_favourite = true`
     preferences into `public.user_durood_favourites` without mutating any
     system rows.
*/

CREATE TABLE IF NOT EXISTS public.user_durood_favourites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  durood_type_id uuid NOT NULL REFERENCES public.durood_types(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, durood_type_id)
);

ALTER TABLE public.user_durood_favourites ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON public.user_durood_favourites TO authenticated;

DO $$ BEGIN
  CREATE POLICY "Users can view own durood favourites" ON public.user_durood_favourites
    FOR SELECT TO authenticated USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own durood favourites" ON public.user_durood_favourites
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own durood favourites" ON public.user_durood_favourites
    FOR DELETE TO authenticated USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS idx_user_durood_favourites_user
  ON public.user_durood_favourites (user_id, durood_type_id);

-- Backfill user-owned favourites without touching shared system rows
INSERT INTO public.user_durood_favourites (user_id, durood_type_id)
SELECT user_id, id
FROM public.durood_types
WHERE is_favourite = true
  AND user_id IS NOT NULL
ON CONFLICT (user_id, durood_type_id) DO NOTHING;
