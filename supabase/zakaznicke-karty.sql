-- Aloiz: Zákaznické karty (28. 12. 2026, zdarma pro všechny).
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
create table if not exists public.loyalty_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 60),    -- obchod nebo vlastní název
  code text not null check (char_length(code) between 1 and 500),   -- obsah čárového nebo QR kódu
  format text not null default '',               -- qr, ean13, code128… (lib/cards.js), prázdné = jen číslo
  web text not null default '',                  -- web obchodu, jen kvůli logu (karty-logo.sql)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists loyalty_cards_user_idx on public.loyalty_cards (user_id);
alter table public.loyalty_cards enable row level security;
-- Kartu vidí a mění jen její majitel, rodina ne (obchody sdílení karty s jinými lidmi zakazují)
drop policy if exists "cards own" on public.loyalty_cards;
create policy "cards own" on public.loyalty_cards for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.loyalty_cards from anon;
grant select, insert, update, delete on public.loyalty_cards to authenticated;
grant all on public.loyalty_cards to service_role;

notify pgrst, 'reload schema';
