-- Aloiz: Balanc na /admin (26. 12. 2026). Ručně zapsané výdaje na provoz a skutečné výdělky.
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
-- Čte a zapisuje jen server pro správce (ADMIN_EMAILS), uživatelé k tabulce přístup nemají.
create table if not exists public.admin_balance (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('out', 'in')), -- out = výdaj, in = výdělek
  title text not null,
  amount numeric(12,2) not null check (amount > 0), -- v Kč
  day date not null,
  created_at timestamptz not null default now()
);
create index if not exists admin_balance_day on public.admin_balance (day desc);
alter table public.admin_balance enable row level security;
revoke all on public.admin_balance from anon, authenticated;
grant all on public.admin_balance to service_role;

notify pgrst, 'reload schema';
