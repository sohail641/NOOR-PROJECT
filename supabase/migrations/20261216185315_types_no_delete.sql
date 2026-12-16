DROP POLICY "Users can delete own tasbeeh types" ON public.tasbeeh_types;
DROP POLICY "Users can delete own durood types" ON public.durood_types;
REVOKE DELETE ON public.tasbeeh_types FROM authenticated;
REVOKE DELETE ON public.durood_types FROM authenticated;
