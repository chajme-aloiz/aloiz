-- Aloiz: písemky a domácí úkoly u hodin v Rozvrhu (30. 12. 2026).
-- Spusť celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
alter table public.timetables add column if not exists work jsonb not null default '[]';   -- stažené ze školy
alter table public.timetables add column if not exists notes jsonb not null default '[]';  -- zapsané rodičem
notify pgrst, 'reload schema';
