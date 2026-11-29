-- Aloiz: napojení školních systémů (zatím Bakaláři).
-- Spusťte v Supabase > SQL Editor > New query > Run. Jde spustit i opakovaně.

-- Propojené školní účty. Čte a zapisuje je jen server (žádná pravidla pro aplikaci),
-- takže zašifrovaný přístupový klíč se do prohlížeče nikdy nedostane. Heslo se neukládá vůbec.
create table if not exists public.school_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  child_id text references public.children on delete set null,
  system text not null default 'bakalari',
  school_name text not null default '',
  school_url text not null,
  username text not null,
  student_name text not null default '',
  token_enc text,                         -- zašifrovaný obnovovací klíč (AES-256-GCM, klíč jen ve Vercelu)
  status text not null default 'ok',      -- ok | relogin (je potřeba znovu zadat heslo)
  last_sync timestamptz,
  last_error text,
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, system, school_url, username)
);
create index if not exists school_links_due_idx on public.school_links (last_sync) where status = 'ok';
alter table public.school_links enable row level security;
revoke all on public.school_links from anon, authenticated;
grant all on public.school_links to service_role;

-- Co už Aloiz ze školního systému přečetl, aby se nic nečetlo dvakrát
create table if not exists public.school_seen (
  link_id uuid not null references public.school_links on delete cascade,
  key text not null,
  at timestamptz not null default now(),
  primary key (link_id, key)
);
alter table public.school_seen enable row level security;
revoke all on public.school_seen from anon, authenticated;
grant all on public.school_seen to service_role;

notify pgrst, 'reload schema';
