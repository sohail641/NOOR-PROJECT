/*
# NOOR — Fix Shared-Table RLS, Ownership Integrity, and System Uniqueness

1. Purpose
   - Fixes the cross-user SELECT leak on `tasbeeh_types`, `durood_types`, and
     `islamic_content` (`USING (true)` -> `USING (user_id IS NULL OR auth.uid() = user_id)`).
   - Locks down `islamic_content` as a read-only system table for `authenticated`.
   - Enforces `is_system` / `user_id` ownership consistency on `tasbeeh_types` and `durood_types`.
   - Adds partial unique indexes for system rows (`WHERE user_id IS NULL`).
*/

-- 1. Fix SELECT policies on shared tables so users only see system rows + their own rows
DROP POLICY "Anyone signed in can read tasbeeh types" ON public.tasbeeh_types;
CREATE POLICY "Users can read system or own tasbeeh types" ON public.tasbeeh_types
  FOR SELECT TO authenticated
  USING (user_id IS NULL OR auth.uid() = user_id);

DROP POLICY "Anyone signed in can read durood types" ON public.durood_types;
CREATE POLICY "Users can read system or own durood types" ON public.durood_types
  FOR SELECT TO authenticated
  USING (user_id IS NULL OR auth.uid() = user_id);

DROP POLICY "Anyone signed in can read islamic content" ON public.islamic_content;
CREATE POLICY "Users can read system or own islamic content" ON public.islamic_content
  FOR SELECT TO authenticated
  USING (user_id IS NULL OR auth.uid() = user_id);

-- 2. Lock down islamic_content writes from authenticated users (read-only system table)
DROP POLICY "Users can insert own content" ON public.islamic_content;
DROP POLICY "Users can update own content" ON public.islamic_content;
DROP POLICY "Users can delete own content" ON public.islamic_content;
REVOKE INSERT, UPDATE, DELETE ON public.islamic_content FROM authenticated;

-- 3. Prevent users from spoofing is_system = true on custom rows
DO $$ BEGIN
  ALTER TABLE public.tasbeeh_types
    ADD CONSTRAINT tasbeeh_types_system_ownership_chk
    CHECK ((is_system = true AND user_id IS NULL) OR (is_system = false AND user_id IS NOT NULL));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.durood_types
    ADD CONSTRAINT durood_types_system_ownership_chk
    CHECK ((is_system = true AND user_id IS NULL) OR (is_system = false AND user_id IS NOT NULL));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 4. Prevent duplicate system rows where user_id IS NULL
CREATE UNIQUE INDEX IF NOT EXISTS uq_tasbeeh_types_system_name
  ON public.tasbeeh_types (name) WHERE user_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_durood_types_system_name
  ON public.durood_types (name) WHERE user_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_islamic_content_system_day_source
  ON public.islamic_content (day_index, source) WHERE user_id IS NULL;
