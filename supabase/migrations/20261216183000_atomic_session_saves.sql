/*
# NOOR — Atomic & Idempotent Tasbeeh / Durood Session Saves

1. Schema changes
   - Add nullable `client_id uuid` to `public.tasbeeh_sessions` and `public.durood_sessions`.
   - Add partial unique indexes on `(user_id, client_id) WHERE client_id IS NOT NULL`
     so retries with the same `client_id` are safely deduplicated per user.

2. Functions (`SECURITY INVOKER`, `SET search_path = ''`)
   - `public.save_tasbeeh_session(...)`
   - `public.save_durood_session(...)`
   Both derive `user_id` from `auth.uid()`, validate `count > 0` and
   `finished_at >= started_at`, insert the session with `ON CONFLICT DO NOTHING`,
   and update the daily total ONLY when a new session row is inserted.

3. Privileges
   - Revoke `EXECUTE` from `PUBLIC` and `anon`; grant `EXECUTE` to `authenticated` only.
*/

ALTER TABLE public.tasbeeh_sessions
  ADD COLUMN IF NOT EXISTS client_id uuid;

ALTER TABLE public.durood_sessions
  ADD COLUMN IF NOT EXISTS client_id uuid;

CREATE UNIQUE INDEX IF NOT EXISTS uq_tasbeeh_sessions_user_client_id
  ON public.tasbeeh_sessions (user_id, client_id)
  WHERE client_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_durood_sessions_user_client_id
  ON public.durood_sessions (user_id, client_id)
  WHERE client_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.save_tasbeeh_session(
  p_client_id uuid,
  p_type_id uuid,
  p_count integer,
  p_target integer,
  p_started_at timestamptz,
  p_finished_at timestamptz,
  p_total_date date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_session public.tasbeeh_sessions%ROWTYPE;
  v_daily_total public.tasbeeh_daily_totals%ROWTYPE;
  v_inserted boolean := false;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF p_client_id IS NULL OR p_type_id IS NULL OR p_total_date IS NULL THEN
    RAISE EXCEPTION 'client_id, type_id, and total_date are required' USING ERRCODE = '23514';
  END IF;

  IF p_count IS NULL OR p_count <= 0 THEN
    RAISE EXCEPTION 'count must be greater than 0' USING ERRCODE = '23514';
  END IF;

  IF p_target IS NOT NULL AND p_target <= 0 THEN
    RAISE EXCEPTION 'target must be greater than 0' USING ERRCODE = '23514';
  END IF;

  IF p_started_at IS NULL OR p_finished_at IS NULL OR p_finished_at < p_started_at THEN
    RAISE EXCEPTION 'finished_at must be >= started_at' USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.tasbeeh_sessions (
    user_id,
    client_id,
    type_id,
    count,
    target,
    started_at,
    finished_at
  )
  VALUES (
    v_user_id,
    p_client_id,
    p_type_id,
    p_count,
    p_target,
    p_started_at,
    p_finished_at
  )
  ON CONFLICT (user_id, client_id) WHERE client_id IS NOT NULL DO NOTHING
  RETURNING * INTO v_session;

  IF FOUND THEN
    v_inserted := true;
    INSERT INTO public.tasbeeh_daily_totals (
      user_id,
      total_date,
      type_id,
      total
    )
    VALUES (
      v_user_id,
      p_total_date,
      p_type_id,
      p_count
    )
    ON CONFLICT (user_id, total_date, type_id)
    DO UPDATE SET
      total = public.tasbeeh_daily_totals.total + EXCLUDED.total,
      updated_at = pg_catalog.now()
    RETURNING * INTO v_daily_total;
  ELSE
    SELECT *
      INTO v_session
      FROM public.tasbeeh_sessions
     WHERE user_id = v_user_id
       AND client_id = p_client_id;

    SELECT *
      INTO v_daily_total
      FROM public.tasbeeh_daily_totals
     WHERE user_id = v_user_id
       AND total_date = p_total_date
       AND type_id = p_type_id;
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'session', pg_catalog.to_jsonb(v_session),
    'daily_total', pg_catalog.to_jsonb(v_daily_total),
    'inserted', v_inserted
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.save_durood_session(
  p_client_id uuid,
  p_type_id uuid,
  p_count integer,
  p_started_at timestamptz,
  p_finished_at timestamptz,
  p_total_date date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_session public.durood_sessions%ROWTYPE;
  v_daily_total public.durood_daily_totals%ROWTYPE;
  v_inserted boolean := false;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF p_client_id IS NULL OR p_type_id IS NULL OR p_total_date IS NULL THEN
    RAISE EXCEPTION 'client_id, type_id, and total_date are required' USING ERRCODE = '23514';
  END IF;

  IF p_count IS NULL OR p_count <= 0 THEN
    RAISE EXCEPTION 'count must be greater than 0' USING ERRCODE = '23514';
  END IF;

  IF p_started_at IS NULL OR p_finished_at IS NULL OR p_finished_at < p_started_at THEN
    RAISE EXCEPTION 'finished_at must be >= started_at' USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.durood_sessions (
    user_id,
    client_id,
    type_id,
    count,
    started_at,
    finished_at
  )
  VALUES (
    v_user_id,
    p_client_id,
    p_type_id,
    p_count,
    p_started_at,
    p_finished_at
  )
  ON CONFLICT (user_id, client_id) WHERE client_id IS NOT NULL DO NOTHING
  RETURNING * INTO v_session;

  IF FOUND THEN
    v_inserted := true;
    INSERT INTO public.durood_daily_totals (
      user_id,
      total_date,
      type_id,
      total
    )
    VALUES (
      v_user_id,
      p_total_date,
      p_type_id,
      p_count
    )
    ON CONFLICT (user_id, total_date, type_id)
    DO UPDATE SET
      total = public.durood_daily_totals.total + EXCLUDED.total,
      updated_at = pg_catalog.now()
    RETURNING * INTO v_daily_total;
  ELSE
    SELECT *
      INTO v_session
      FROM public.durood_sessions
     WHERE user_id = v_user_id
       AND client_id = p_client_id;

    SELECT *
      INTO v_daily_total
      FROM public.durood_daily_totals
     WHERE user_id = v_user_id
       AND total_date = p_total_date
       AND type_id = p_type_id;
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'session', pg_catalog.to_jsonb(v_session),
    'daily_total', pg_catalog.to_jsonb(v_daily_total),
    'inserted', v_inserted
  );
END;
$$;

REVOKE ALL ON FUNCTION public.save_tasbeeh_session(uuid, uuid, integer, integer, timestamptz, timestamptz, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_tasbeeh_session(uuid, uuid, integer, integer, timestamptz, timestamptz, date) TO authenticated;

REVOKE ALL ON FUNCTION public.save_durood_session(uuid, uuid, integer, timestamptz, timestamptz, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_durood_session(uuid, uuid, integer, timestamptz, timestamptz, date) TO authenticated;
