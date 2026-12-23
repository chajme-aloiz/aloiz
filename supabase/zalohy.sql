-- Aloiz: Zálohy ve Výdajích (23. 12. 2026). Rozpis záloh z faktury (elektřina, plyn, voda…) u pravidelné platby.
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
-- Potřebuje predplatne-sluzby.sql (už spuštěné). Bez tohoto kroku se z faktury uloží jen nejbližší záloha.
alter table public.subs add column if not exists advances jsonb not null default '[]'::jsonb; -- [{"day":"2027-04-03","amount":6510}]

notify pgrst, 'reload schema';
