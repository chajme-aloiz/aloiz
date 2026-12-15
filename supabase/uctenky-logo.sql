-- Aloiz: logo značky u účtenky (místo ikonky v seznamu účtenek).
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
alter table public.receipts add column if not exists logo text not null default '';

notify pgrst, 'reload schema';
