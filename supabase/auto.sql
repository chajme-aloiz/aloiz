-- Aloiz: modul Auto (od tarifu Zlatá klasika). Auta rodiny a jejich servisní kniha.
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
create table if not exists public.cars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  family_id uuid,
  name text not null default '',            -- jak auto rodina volá („Octavia“, „Tátovo auto“)
  plate text not null default '',           -- SPZ
  model text not null default '',           -- značka a model z dokladů
  dash text not null default '',            -- popis palubní desky (podle něj AI pozná auto z fotky tachometru)
  stk_until date,                           -- příští STK
  ins_until date,                           -- konec povinného ručení
  vig_until date,                           -- konec dálniční známky
  oil_km int not null default 15000,        -- výměna oleje po … km; 0 = vypnuto
  oil_months int not null default 12,       -- … nebo po … měsících; 0 = vypnuto
  mounted text not null default '',         -- co je teď na autě: summer / winter / ''
  mounted_day date,                         -- kdy to rodič ručně zadal (novější přezutí ze servisní knihy má přednost)
  tires jsonb not null default '{}',        -- {summer:{size,dot,depth,bought,shop}, winter:{…}}
  tasks jsonb not null default '{}',        -- připomínky (items.id) podle druhu: stk, oil, swap, km, ins, vig
  created_at timestamptz not null default now()
);
create table if not exists public.car_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  family_id uuid,
  car_id uuid references public.cars on delete cascade,     -- null = AI nepoznala auto, apka se zeptá
  source_id uuid references public.sources on delete set null, -- doklad (fotka, PDF, e-mail)
  kind text not null default 'servis',      -- servis, oprava, stk, prezuti, pneu, pojisteni, znamka, km, jine
  oil boolean not null default false,       -- měnil se olej
  day date,
  km int,                                   -- stav tachometru
  title text not null default '',
  price numeric,
  currency text not null default 'CZK',
  shop text not null default '',            -- servis / obchod
  web text not null default '',             -- doména (objednat znovu, logo)
  phone text not null default '',
  address text not null default '',
  season text not null default '',          -- pneumatiky: summer / winter
  info jsonb not null default '{}',         -- další údaje z dokladu (rozměr a rok výroby pneu, příští STK…)
  dash text not null default '',            -- popis palubní desky z fotky tachometru
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists cars_family_idx on public.cars (family_id);
create index if not exists car_log_family_idx on public.car_log (family_id, day desc);
create index if not exists car_log_car_idx on public.car_log (car_id);
create index if not exists car_log_source_idx on public.car_log (source_id);
drop trigger if exists set_family on public.cars;
create trigger set_family before insert on public.cars for each row execute function public.set_family();
drop trigger if exists set_family on public.car_log;
create trigger set_family before insert on public.car_log for each row execute function public.set_family();
alter table public.cars enable row level security;
alter table public.car_log enable row level security;
drop policy if exists "family cars" on public.cars;
create policy "family cars" on public.cars for all
  using (family_id = public.my_family()) with check (family_id = public.my_family());
drop policy if exists "family car_log" on public.car_log;
create policy "family car_log" on public.car_log for all
  using (family_id = public.my_family()) with check (family_id = public.my_family());
grant select, insert, update, delete on public.cars, public.car_log to authenticated;
grant all on public.cars, public.car_log to service_role;

notify pgrst, 'reload schema';
