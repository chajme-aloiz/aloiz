-- Aloiz: Zákaznické karty, logo vlastního obchodu (29. 12. 2026). Spouští se po zakaznicke-karty.sql.
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
alter table public.loyalty_cards add column if not exists web text not null default '';
notify pgrst, 'reload schema';
