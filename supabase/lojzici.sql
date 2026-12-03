-- Lojzíci: počítání použití AI (placeného Clauda) u každého uživatele.
-- Spusť jednou v Supabase > SQL Editor. Dokud to neproběhne, aplikace nic nepočítá ani neomezuje.

create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  kind text not null default '',      -- 'foto', 'pdf', 'text', 'hlas', 'email', 'whatsapp', 'bakalari', 'dotaz'
  label text not null default '',     -- co se četlo nebo na co se ptal
  source_id uuid references public.sources on delete set null
);
create index if not exists ai_usage_user_time on public.ai_usage (user_id, created_at desc);

alter table public.ai_usage enable row level security;
drop policy if exists "ai_usage own read" on public.ai_usage;
create policy "ai_usage own read" on public.ai_usage for select using (user_id = auth.uid());
drop policy if exists "ai_usage own link" on public.ai_usage;
create policy "ai_usage own link" on public.ai_usage for update using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Zapisuje jen server. Uživatel smí jen doplnit odkaz na zdroj, nic smazat ani přepsat.
grant select on public.ai_usage to authenticated;
grant update (source_id) on public.ai_usage to authenticated;
grant all on public.ai_usage to service_role;

-- Vlastní počet Lojzíků pro jeden účet (budoucí placené tarify). Kdo tu není, má výchozí AI_LIMIT. -1 = bez omezení.
-- Model: Haiku pro všechny; Sonnet jen s volitelným sloupcem model = 'sonnet' (alter table public.ai_plans add column if not exists model text;).
-- Mění jen provozovatel (SQL nebo server), uživatel to sám přepsat nemůže.
create table if not exists public.ai_plans (
  user_id uuid primary key references auth.users on delete cascade,
  ai_limit integer not null,
  updated_at timestamptz not null default now()
);
alter table public.ai_plans enable row level security;
grant all on public.ai_plans to service_role;
