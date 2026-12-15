-- Aloiz: logo obchodu u účtenky (když značka logo nemá).
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
alter table public.receipts add column if not exists shop_logo text not null default '';

notify pgrst, 'reload schema';
