/*
# NOOR — Make durood_types.arabic Optional

Allows custom and system durood_types rows to omit Arabic text (`arabic` nullable)
instead of storing the English name in the `arabic` column.
*/

ALTER TABLE public.durood_types
  ALTER COLUMN arabic DROP NOT NULL;
