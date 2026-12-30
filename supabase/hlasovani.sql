-- Aloiz: Hlasování o termínu (30. 12. 2026, Kalendář > Najít volno).
-- Spusť celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
-- Termíny vybere rodič, hlasuje rodina v aplikaci a kdokoli s odkazem /hlasovani/<kód>.
-- Po 90 dnech se hlasování i se jmény samo smaže (app/api/push/cron).

create table if not exists public.polls (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  family_id uuid,
  title text not null check (char_length(title) between 1 and 80),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 5), -- [{id, date, endDate, time, endTime}]
  who jsonb not null default '{}'::jsonb,   -- pro koho bude událost: {childId, also, forParents, forKids}
  picked text not null default '',          -- id vybraného termínu, prázdné = ještě se hlasuje
  created_at timestamptz not null default now()
);
create index if not exists polls_family_idx on public.polls (family_id);
create index if not exists polls_user_idx on public.polls (user_id);

create table if not exists public.poll_votes (
  poll_id uuid not null references public.polls on delete cascade,
  voter text not null check (char_length(voter) between 8 and 80), -- id účtu, u hosta g:<náhodný kód z jeho prohlížeče>
  user_id uuid references auth.users on delete cascade,            -- prázdné u hosta
  name text not null default '' check (char_length(name) <= 40),
  answers jsonb not null default '{}'::jsonb,                      -- {<id termínu>: yes | maybe | no}
  updated_at timestamptz not null default now(),
  primary key (poll_id, voter)
);
create index if not exists poll_votes_user_idx on public.poll_votes (user_id);

-- Rodina podle účtu, který hlasování založil
drop trigger if exists set_family on public.polls;
create trigger set_family before insert on public.polls for each row execute function public.set_family();

alter table public.polls enable row level security;
alter table public.poll_votes enable row level security;

drop policy if exists "polls" on public.polls;
create policy "polls" on public.polls for all to authenticated
  using (family_id = public.my_family() and public.my_role() = 'full')
  with check (family_id = public.my_family() and public.my_role() = 'full');

-- Hlasy vidí celá rodina, zapsat a změnit jde jen vlastní. Hosty zapisuje jen server.
drop policy if exists "poll votes read" on public.poll_votes;
create policy "poll votes read" on public.poll_votes for select to authenticated
  using (exists (select 1 from public.polls p where p.id = poll_id));
drop policy if exists "poll votes insert" on public.poll_votes;
create policy "poll votes insert" on public.poll_votes for insert to authenticated
  with check (user_id = auth.uid() and voter = auth.uid()::text and exists (select 1 from public.polls p where p.id = poll_id));
drop policy if exists "poll votes update" on public.poll_votes;
create policy "poll votes update" on public.poll_votes for update to authenticated
  using (user_id = auth.uid() and exists (select 1 from public.polls p where p.id = poll_id))
  with check (user_id = auth.uid() and voter = auth.uid()::text);

revoke all on public.polls, public.poll_votes from anon, authenticated;
grant select, insert, update, delete on public.polls to authenticated;
grant select, insert, update on public.poll_votes to authenticated;
grant all on public.polls, public.poll_votes to service_role;

notify pgrst, 'reload schema';
