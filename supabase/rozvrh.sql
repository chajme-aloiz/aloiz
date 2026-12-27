-- Aloiz: modul Rozvrh (27. 12. 2026, od tarifu Pohodinda).
-- Spusť celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
-- Jeden rozvrh na dítě. Zapisuje jen server (/api/timetable), který hlídá tarif a práva; aplikace jen čte.
create table if not exists public.timetables (
  child_id text primary key references public.children on delete cascade,
  source text not null default 'hand',            -- school (školní systém), photo (z fotky), hand (ručně)
  link_id uuid references public.school_links on delete set null, -- ze kterého připojení se stahuje
  student text not null default '',               -- který žák to v připojeném účtu je
  hours jsonb not null default '[]',              -- zvonění
  lessons jsonb not null default '[]',            -- stálý rozvrh
  days jsonb not null default '{}',               -- skutečné dny ze školy (suplování, odpadlé hodiny, volno)
  bring jsonb not null default '{}',              -- co s sebou podle předmětu
  notify boolean not null default true,           -- upozornit na změnu začátku nebo konce vyučování
  synced_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists timetables_link_idx on public.timetables (link_id);
alter table public.timetables enable row level security;
-- Rozvrh vidí každý, kdo vidí dítě (pravidla tabulky children: rodina, vybrané děti u chůvy, střídavá péče)
drop policy if exists "timetables read" on public.timetables;
create policy "timetables read" on public.timetables for select to authenticated
  using (exists (select 1 from public.children c where c.id = child_id));
revoke all on public.timetables from anon, authenticated;
grant select on public.timetables to authenticated;
grant all on public.timetables to service_role;

notify pgrst, 'reload schema';
