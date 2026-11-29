-- Aloiz: konec akce („Do kdy“), hlavně pro vícedenní akce (výlet, škola v přírodě).
-- Spusťte v Supabase > SQL Editor > New query > Run. Jde spustit i opakovaně.

alter table public.items add column if not exists end_date text not null default '';  -- YYYY-MM-DD nebo prázdné (= stejný den)
alter table public.items add column if not exists end_time text not null default '';  -- HH:MM nebo prázdné

-- Ať Data API hned ví o nových sloupcích
notify pgrst, 'reload schema';
