-- Aloiz: Výdaje, přehled příjmů a výdajů rodiny (22. 12. 2026, tarif Zlatá klasika a vyšší).
-- Spusť celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
-- Částky, názvy a kategorie jsou zašifrované na serveru (sloupec data, klíč jen ve Vercelu), v databázi je čitelný jen den.
-- Aplikace sem nesahá přímo, vše jde přes server (/api/expenses): kdo co vidí, hlídá lib/expenses-server.ts.

-- ===== Pohyby =====
-- src: manual = zapsaný ručně, csv = z výpisu, sub = platba předplatného, auto = úprava pohybu z účtenky, auta nebo úkolu
-- key: aby nic nebylo dvakrát (u výpisu otisk pohybu, u automatických číslo záznamu, u ručních prázdné)
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  family_id uuid not null,
  day date not null,
  src text not null check (src in ('manual', 'csv', 'sub', 'auto')),
  key text,
  private boolean not null default false,       -- vidí jen user_id
  data text not null,                           -- zašifrovaně: částka, měna, název, kategorie, pro koho, poznámka
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists expenses_family_day_idx on public.expenses (family_id, day);
create index if not exists expenses_user_idx on public.expenses (user_id);
create unique index if not exists expenses_key_idx on public.expenses (family_id, key);

-- ===== Zapamatované zařazení obchodů =====
create table if not exists public.expense_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  family_id uuid not null,
  key text not null,                            -- otisk názvu
  data text not null,                           -- zašifrovaně: název a kategorie
  created_at timestamptz not null default now()
);
create unique index if not exists expense_rules_key_idx on public.expense_rules (family_id, key);
create index if not exists expense_rules_user_idx on public.expense_rules (user_id);

-- ===== Souhlas při prvním otevření modulu =====
create table if not exists public.expense_consents (
  user_id uuid primary key references auth.users on delete cascade,
  agreed_at timestamptz not null default now()
);

-- Jen server: z aplikace ani s veřejným klíčem se k tabulkám nikdo nedostane
alter table public.expenses enable row level security;
alter table public.expense_rules enable row level security;
alter table public.expense_consents enable row level security;
revoke all on public.expenses, public.expense_rules, public.expense_consents from anon, authenticated;
grant all on public.expenses, public.expense_rules, public.expense_consents to service_role;

notify pgrst, 'reload schema';
