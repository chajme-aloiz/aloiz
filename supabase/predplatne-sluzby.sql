-- Aloiz: Předplatné a smlouvy (17. 12. 2026, tarif Zlatá klasika a vyšší).
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
create table if not exists public.subs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  family_id uuid,
  source_id uuid references public.sources on delete set null,  -- poslední faktura nebo e-mail
  name text not null default '',                 -- služba (Netflix, O2 mobil…)
  logo text not null default '',                 -- web poskytovatele pro logo (netflix.com)
  category text not null default 'other',        -- media, phone, energy, insurance, sport, software, other
  amount numeric,                                -- kolik za jedno období
  currency text not null default 'CZK',
  period text not null default '',               -- month, quarter, half, year, week
  next_pay date,                                 -- příští platba nebo obnovení
  contract_until date,                           -- smlouva do (doba určitá, konec pojistného období)
  notice_days int,                               -- výpovědní lhůta ve dnech
  auto_renew boolean not null default true,      -- samo se prodlužuje
  cancel_url text not null default '',           -- kde se dá zrušit
  remind boolean not null default false,         -- připomenout před prodloužením (úkol)
  task_id text not null default '',              -- úkol „Zrušit, nebo nechat“ (items.id)
  checked boolean not null default true,         -- false = nové nebo změněné od AI, ke kontrole
  approval_required boolean not null default false,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists subs_family_idx on public.subs (family_id);
create index if not exists subs_source_idx on public.subs (source_id);
drop trigger if exists set_family on public.subs;
create trigger set_family before insert on public.subs for each row execute function public.set_family();
alter table public.subs enable row level security;
drop policy if exists "family subs" on public.subs;
create policy "family subs" on public.subs for all
  using (family_id = public.my_family()) with check (family_id = public.my_family());
grant select, insert, update, delete on public.subs to authenticated;
grant all on public.subs to service_role;

notify pgrst, 'reload schema';
