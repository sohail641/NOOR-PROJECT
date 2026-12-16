/*
# NOOR — Soft-Archive Custom Tasbeeh & Durood Types

Adds nullable `archived_at timestamptz` to `public.tasbeeh_types` and
`public.durood_types` so custom items can be hidden and restored without
triggering `ON DELETE CASCADE` on historical sessions, daily totals, or
user favourites.
*/

ALTER TABLE public.tasbeeh_types
  ADD COLUMN archived_at timestamptz;

ALTER TABLE public.durood_types
  ADD COLUMN archived_at timestamptz;
