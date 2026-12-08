-- Zkouška Aloize bez registrace (ochutnávka). Spusť jednou v Supabase > SQL Editor.
-- Dokud to neproběhne, zkušební účty si přes AI nic přečíst nemohou (ostatní jde).

-- Kdo už na zkoušku jednou četl přes AI (každý zkušební účet jen jednou) a z jaké IP adresy (jen otisk, ne adresa).
create table if not exists public.trial_ai (
  user_id uuid primary key,
  ip_hash text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists trial_ai_ip_time on public.trial_ai (ip_hash, created_at);
create index if not exists trial_ai_time on public.trial_ai (created_at);
alter table public.trial_ai enable row level security;
revoke all on public.trial_ai from anon, authenticated;
grant all on public.trial_ai to service_role;

-- Neregistrované (anonymní) účty starší než N dní: server je po jednom smaže i s daty a fotkami.
create or replace function public.trial_stale(days integer, max_rows integer default 10)
returns table (id uuid)
language sql security definer set search_path = '' as $$
  select u.id from auth.users u
  where u.is_anonymous is true and u.created_at < now() - make_interval(days => days)
  order by u.created_at
  limit max_rows;
$$;
revoke all on function public.trial_stale(integer, integer) from public, anon, authenticated;
grant execute on function public.trial_stale(integer, integer) to service_role;
