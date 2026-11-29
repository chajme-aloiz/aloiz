-- Aloiz: zpětná vazba (Nastavení > Nahlásit chybu / nápad).
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
-- Zprávy ukládá jen server, rodiče je nemůžou číst ani měnit. Najdete je v Supabase > Table Editor > feedback.
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade,  -- se zrušením účtu zmizí i jeho zprávy
  email text not null default '',          -- e-mail rodiče, aby šlo odpovědět
  kind text not null default 'bug' check (kind in ('bug','idea','other')),
  message text not null,
  lang text not null default '',
  device text not null default '',         -- prohlížeč a zařízení (pomáhá najít chybu)
  done boolean not null default false,     -- zaškrtněte, až to vyřešíte
  created_at timestamptz not null default now()
);
create index if not exists feedback_created_idx on public.feedback (created_at desc);
alter table public.feedback enable row level security;
grant all on public.feedback to service_role;

notify pgrst, 'reload schema';
