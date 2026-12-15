-- Aloiz: adresa prodejny u účtenky (okénko po klepnutí na obchod).
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
alter table public.receipts add column if not exists shop_address text not null default '';

notify pgrst, 'reload schema';
