-- Aloiz: nové účtenky ke kontrole (tečka a řádek „Účtenky ke kontrole“ na Dnes, dokud účtenku neotevřeš).
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
alter table public.receipts add column if not exists checked boolean not null default false;
alter table public.receipts add column if not exists approval_required boolean not null default false;

notify pgrst, 'reload schema';
