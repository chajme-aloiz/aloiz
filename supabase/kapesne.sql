-- Aloiz: Kapesné a Táta Banka (29. 12. 2026, tarif Zlatá klasika a vyšší).
-- Spusť celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
-- Jen zápisy o penězích v rodině, žádné skutečné peníze ani čísla účtů. Výpočty jsou v lib/pocket.js.

-- ===== Nastavení kapesného a banky, jedno na dítě a domácnost =====
create table if not exists public.pocket_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  family_id uuid,
  child_id text not null references public.children on delete cascade,
  currency text not null default 'CZK' check (currency ~ '^[A-Z]{3}$'),
  amount numeric(12,2) not null default 0 check (amount >= 0),      -- kapesné za týden nebo měsíc
  period text not null default 'week' check (period in ('week', 'month')),
  pay_day int not null default 5 check (pay_day between 1 and 31),  -- týdně 1 = pondělí … 7, měsíčně den, 31 = poslední
  pay_from date not null default current_date,                      -- od kdy se hlídají výplaty
  bank_on boolean not null default true,
  bank text not null default '' check (char_length(bank) <= 40),    -- název banky, prázdné = Táta Banka
  to_bank numeric(12,2) not null default 0 check (to_bank >= 0),    -- kolik z kapesného jde rovnou do banky
  rate numeric(5,2) not null default 1 check (rate between 0 and 20), -- úrok v % za týden nebo měsíc
  rate_period text not null default 'week' check (rate_period in ('week', 'month')),
  cap numeric(12,2) check (cap > 0),                                -- úročí se nejvýš tahle částka
  int_to date not null default current_date,                        -- do kdy už je úrok připsaný
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists pocket_accounts_child_idx on public.pocket_accounts (family_id, child_id);
create index if not exists pocket_accounts_kid_idx on public.pocket_accounts (child_id);
create index if not exists pocket_accounts_user_idx on public.pocket_accounts (user_id);

-- ===== Pohyby =====
-- pay = kapesné, in = vklad, out = výběr, int = úrok, lock = zamčeno v trezoru, unlock = vráceno z trezoru
create table if not exists public.pocket_moves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  family_id uuid,
  child_id text not null references public.children on delete cascade,
  day date not null,
  kind text not null check (kind in ('pay', 'in', 'out', 'int', 'lock', 'unlock')),
  amount numeric(12,2) not null default 0,      -- změna zůstatku v bance (se znaménkem)
  cash numeric(12,2) not null default 0,        -- kapesné vyplacené do ruky
  extra numeric(12,2) not null default 0,       -- kolik z vráceného trezoru je úrok
  rate numeric(6,2),                            -- trezor: úrok za celou dobu v %
  until date,                                   -- trezor: do kdy
  note text not null default '' check (char_length(note) <= 80),
  key text,                                     -- pay:<den>, int:<den>, vault:<id>: aby nic nebylo dvakrát
  created_at timestamptz not null default now()
);
create unique index if not exists pocket_moves_key_idx on public.pocket_moves (family_id, child_id, key);
create index if not exists pocket_moves_kid_idx on public.pocket_moves (child_id, day);
create index if not exists pocket_moves_user_idx on public.pocket_moves (user_id);

-- ===== Na co dítě šetří =====
create table if not exists public.pocket_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  family_id uuid,
  child_id text not null references public.children on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  amount numeric(12,2) not null check (amount > 0),
  created_at timestamptz not null default now()
);
create index if not exists pocket_goals_family_idx on public.pocket_goals (family_id);
create index if not exists pocket_goals_kid_idx on public.pocket_goals (child_id);
create index if not exists pocket_goals_user_idx on public.pocket_goals (user_id);

-- Vidí a mění jen dospělí s plným přístupem k rodině, chůva a babička se čtením ne
do $$ declare tb text; begin
  foreach tb in array array['pocket_accounts', 'pocket_moves', 'pocket_goals'] loop
    execute format('drop trigger if exists set_family on public.%I', tb);
    execute format('create trigger set_family before insert on public.%I for each row execute function public.set_family()', tb);
    execute format('alter table public.%I enable row level security', tb);
    execute format('drop policy if exists "pocket" on public.%I', tb);
    execute format('create policy "pocket" on public.%I for all to authenticated using (family_id = public.my_family() and public.my_role() = ''full'') with check (family_id = public.my_family() and public.my_role() = ''full'')', tb);
    execute format('revoke all on public.%I from anon', tb);
    execute format('grant select, insert, update, delete on public.%I to authenticated', tb);
    execute format('grant all on public.%I to service_role', tb);
  end loop;
end $$;

-- Když se člen přesune do společné rodiny (přijatá pozvánka), jeho kapesné jde s ním
create or replace function public.move_pocket() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.pocket_accounts set family_id = new.family_id where child_id = new.id and family_id is not distinct from old.family_id;
  update public.pocket_moves set family_id = new.family_id where child_id = new.id and family_id is not distinct from old.family_id;
  update public.pocket_goals set family_id = new.family_id where child_id = new.id and family_id is not distinct from old.family_id;
  return new;
end $$;
revoke execute on function public.move_pocket() from public, anon, authenticated;
drop trigger if exists move_pocket on public.children;
create trigger move_pocket after update of family_id on public.children
  for each row when (old.family_id is distinct from new.family_id) execute function public.move_pocket();

notify pgrst, 'reload schema';
