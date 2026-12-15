-- Aloiz: Účtenky a hlídání záruk (první verze, zatím jen pro správce).
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  family_id uuid,
  source_id uuid references public.sources on delete set null,  -- fotka, PDF nebo e-mail s účtenkou
  shop text not null default '',                 -- obchod
  bought date,                                   -- datum nákupu
  total numeric,                                 -- celková cena
  currency text not null default 'CZK',
  product text not null default '',              -- co se koupilo (hlavní věc)
  lines jsonb not null default '[]',             -- položky dokladu [{name, qty, price}]
  warranty boolean not null default false,       -- má smysl hlídat záruku
  warranty_months int,                           -- délka záruky (výchozí 24)
  warranty_until date,                           -- konec záruky
  online boolean not null default false,         -- nákup přes internet
  task_id text not null default '',              -- úkol „Končí záruka“ (items.id)
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists receipts_family_idx on public.receipts (family_id, bought desc);
create index if not exists receipts_source_idx on public.receipts (source_id);
drop trigger if exists set_family on public.receipts;
create trigger set_family before insert on public.receipts for each row execute function public.set_family();
alter table public.receipts enable row level security;
drop policy if exists "family receipts" on public.receipts;
create policy "family receipts" on public.receipts for all
  using (family_id = public.my_family()) with check (family_id = public.my_family());
grant select, insert, update, delete on public.receipts to authenticated;
grant all on public.receipts to service_role;

-- Zdroj s účtenkou se nešifruje klíčem v zařízení (otevře ho celá rodina kdekoli); apka ho pak nezašifruje dodatečně
alter table public.sources add column if not exists keep_open boolean not null default false;

notify pgrst, 'reload schema';
