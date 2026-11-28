-- Aloiz: společná rodina pro víc účtů (např. oba rodiče).
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Jde spustit i opakovaně.
--
-- Každý účet patří do jedné rodiny. Členové rodiny, události, úkoly a zdroje patří rodině,
-- takže je vidí všichni její dospělí. Pojmenování členů má každý účet své (member_names).

create extension if not exists pgcrypto;

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create table if not exists public.family_members (
  user_id uuid primary key references auth.users on delete cascade,
  family_id uuid not null references public.families on delete cascade,
  self_child_id text,                       -- který člen rodiny je tento účet („Já“)
  display_name text not null default '',    -- jméno do pozvánky a upozornění, např. „Jakub“
  joined_at timestamptz not null default now()
);
create index if not exists family_members_family_idx on public.family_members (family_id);

-- Rodina přihlášeného uživatele (pro pravidla RLS)
create or replace function public.my_family() returns uuid
language sql stable security definer set search_path = public as $$
  select family_id from public.family_members where user_id = auth.uid()
$$;

-- Rodina daného účtu; když ještě žádnou nemá, založí ji
create or replace function public.ensure_family(u uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare f uuid;
begin
  if u is null then return null; end if;
  select family_id into f from public.family_members where user_id = u;
  if f is null then
    insert into public.families default values returning id into f;
    insert into public.family_members (user_id, family_id) values (u, f) on conflict (user_id) do nothing;
    select family_id into f from public.family_members where user_id = u;
  end if;
  return f;
end $$;

-- Je účet (podle id v textu, např. složka v úložišti) ve stejné rodině jako přihlášený?
create or replace function public.in_my_family(u text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.family_members m
    where m.user_id::text = u and m.family_id = (select family_id from public.family_members where user_id = auth.uid()))
$$;

revoke execute on function public.ensure_family(uuid) from public, anon, authenticated;

-- Každý stávající účet dostane svou rodinu
do $$ begin perform public.ensure_family(id) from auth.users; end $$;

-- Data patří rodině
alter table public.children add column if not exists family_id uuid references public.families on delete cascade;
alter table public.items add column if not exists family_id uuid references public.families on delete cascade;
alter table public.sources add column if not exists family_id uuid references public.families on delete cascade;

update public.children c set family_id = m.family_id from public.family_members m where c.family_id is null and m.user_id = c.user_id;
update public.items i set family_id = m.family_id from public.family_members m where i.family_id is null and m.user_id = i.user_id;
update public.sources s set family_id = m.family_id from public.family_members m where s.family_id is null and m.user_id = s.user_id;

create index if not exists children_family_idx on public.children (family_id);
create index if not exists items_family_idx on public.items (family_id);
create index if not exists sources_family_idx on public.sources (family_id);

-- Nový záznam se sám zařadí do rodiny toho, kdo ho přidal (i ze serveru: e-mail, WhatsApp)
create or replace function public.set_family() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.family_id is null then new.family_id := public.ensure_family(coalesce(new.user_id, auth.uid())); end if;
  return new;
end $$;
drop trigger if exists set_family on public.children;
create trigger set_family before insert on public.children for each row execute function public.set_family();
drop trigger if exists set_family on public.items;
create trigger set_family before insert on public.items for each row execute function public.set_family();
drop trigger if exists set_family on public.sources;
create trigger set_family before insert on public.sources for each row execute function public.set_family();

-- Kdo je v rodině, vidí a mění všechno rodinné
drop policy if exists "own children" on public.children;
drop policy if exists "family children" on public.children;
create policy "family children" on public.children for all
  using (family_id = public.my_family()) with check (family_id = public.my_family());
drop policy if exists "own items" on public.items;
drop policy if exists "family items" on public.items;
create policy "family items" on public.items for all
  using (family_id = public.my_family()) with check (family_id = public.my_family());
drop policy if exists "own sources" on public.sources;
drop policy if exists "family sources" on public.sources;
create policy "family sources" on public.sources for all
  using (family_id = public.my_family()) with check (family_id = public.my_family());

-- Členové rodiny vidí jeden druhého; každý smí změnit jen své jméno a to, který člen je „Já“
alter table public.family_members enable row level security;
alter table public.families enable row level security;
drop policy if exists "family members read" on public.family_members;
create policy "family members read" on public.family_members for select using (family_id = public.my_family());
drop policy if exists "own membership update" on public.family_members;
create policy "own membership update" on public.family_members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.family_members from authenticated, anon;
grant select on public.family_members to authenticated;
grant update (self_child_id, display_name) on public.family_members to authenticated;
grant all on public.families, public.family_members to service_role;

-- Vlastní pojmenování členů rodiny (každý účet své, např. „Bětka“ místo „Alžběta“)
create table if not exists public.member_names (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  child_id text not null references public.children on delete cascade,
  name text not null default '',
  primary key (user_id, child_id)
);
alter table public.member_names enable row level security;
drop policy if exists "own member names" on public.member_names;
create policy "own member names" on public.member_names for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.member_names to authenticated;
grant all on public.member_names to service_role;

-- Pozvánky do rodiny: odkaz platí 7 dní a jde použít jen jednou
create table if not exists public.family_invites (
  token text primary key default encode(gen_random_bytes(16), 'hex'),
  family_id uuid not null references public.families on delete cascade,
  created_by uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references auth.users on delete set null,
  used_at timestamptz
);
alter table public.family_invites enable row level security;
grant all on public.family_invites to service_role;

create or replace function public.create_invite() returns text
language plpgsql security definer set search_path = public as $$
declare tok text;
begin
  if auth.uid() is null then raise exception 'login'; end if;
  insert into public.family_invites (family_id, created_by) values (public.ensure_family(auth.uid()), auth.uid()) returning token into tok;
  return tok;
end $$;

-- Kdo zve a jestli pozvánka ještě platí (pro obrazovku „Připojit se k rodině“)
create or replace function public.invite_info(tok text)
returns table (inviter text, valid boolean, already boolean)
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(m.display_name, ''), ''),
         i.used_by is null and i.expires_at > now(),
         i.family_id = (select family_id from public.family_members where user_id = auth.uid())
  from public.family_invites i
  left join public.family_members m on m.user_id = i.created_by
  where i.token = tok
$$;

-- Připojit se k rodině. Když byl účet ve své rodině sám, jeho záznamy se přenesou do nové.
create or replace function public.join_family(tok text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv public.family_invites; me uuid := auth.uid(); old uuid; others int;
begin
  if me is null then raise exception 'login'; end if;
  select * into inv from public.family_invites where token = tok for update;
  if not found or inv.used_by is not null or inv.expires_at < now() then raise exception 'invite_invalid'; end if;
  old := public.ensure_family(me);
  if old = inv.family_id then return old; end if;
  select count(*) into others from public.family_members where family_id = old and user_id <> me;
  if others = 0 then
    update public.children set family_id = inv.family_id where family_id = old;
    update public.items set family_id = inv.family_id where family_id = old;
    update public.sources set family_id = inv.family_id where family_id = old;
  end if;
  update public.family_members set family_id = inv.family_id, joined_at = now() where user_id = me;
  update public.family_invites set used_by = me, used_at = now() where token = tok;
  if others = 0 then delete from public.families where id = old; end if;
  return inv.family_id;
end $$;

-- Odejít z rodiny: účet dostane novou prázdnou rodinu, společné záznamy zůstanou ostatním
create or replace function public.leave_family() returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); old uuid; f uuid; others int;
begin
  if me is null then raise exception 'login'; end if;
  old := public.ensure_family(me);
  select count(*) into others from public.family_members where family_id = old and user_id <> me;
  if others = 0 then return old; end if;
  insert into public.families default values returning id into f;
  update public.family_members set family_id = f, self_child_id = null, joined_at = now() where user_id = me;
  delete from public.member_names where user_id = me;
  return f;
end $$;

-- Spojit dva stejné členy rodiny (např. oba rodiče zapsali stejné dítě): položky přejdou na jednoho
create or replace function public.merge_members(keep text, drop_id text) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family();
begin
  if f is null or keep = drop_id then raise exception 'not_allowed'; end if;
  if (select count(*) from public.children where id in (keep, drop_id) and family_id = f) <> 2 then raise exception 'not_allowed'; end if;
  update public.items set child_id = keep where child_id = drop_id and family_id = f;
  update public.family_members set self_child_id = keep where self_child_id = drop_id and family_id = f;
  delete from public.member_names where child_id = drop_id;
  delete from public.children where id = drop_id and family_id = f;
end $$;

grant execute on function public.create_invite(), public.invite_info(text), public.join_family(text),
  public.leave_family(), public.merge_members(text, text) to authenticated;

-- Novému účtu hned založit profil i rodinu
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, lower(new.email))
  on conflict (id) do nothing;
  perform public.ensure_family(new.id);
  return new;
end $$;

-- Fotky a PDF ve zdrojích: vidí je celá rodina
drop policy if exists "aloiz own files read" on storage.objects;
drop policy if exists "aloiz family files read" on storage.objects;
create policy "aloiz family files read" on storage.objects for select to authenticated
  using (bucket_id = 'sources' and public.in_my_family((storage.foldername(name))[1]));
drop policy if exists "aloiz own files delete" on storage.objects;
drop policy if exists "aloiz family files delete" on storage.objects;
create policy "aloiz family files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'sources' and public.in_my_family((storage.foldername(name))[1]));

notify pgrst, 'reload schema';
