/*
# NOOR — Make tasbeeh_types.arabic Optional & Seed 5 System Tasbeeh Types

1. Purpose
   - Allows system tasbeeh_types rows to omit Arabic text (`arabic` nullable).
   - Idempotently seeds the 5 core system tasbeeh_types (SubhanAllah,
     Alhamdulillah, Allahu Akbar, Astaghfirullah, La ilaha illallah) with
     `user_id = NULL`, `is_system = true`, `default_target`, and `sort_order`.
*/

ALTER TABLE public.tasbeeh_types
  ALTER COLUMN arabic DROP NOT NULL;

INSERT INTO public.tasbeeh_types (name, default_target, is_system, sort_order)
VALUES
  ('SubhanAllah', 33, true, 1),
  ('Alhamdulillah', 33, true, 2),
  ('Allahu Akbar', 34, true, 3),
  ('Astaghfirullah', 100, true, 4),
  ('La ilaha illallah', 100, true, 5)
ON CONFLICT (name) WHERE user_id IS NULL DO NOTHING;
