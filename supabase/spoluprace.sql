-- Aloiz: spolupráce v rodině.
--  1) Kdo co vyřeší: u události nebo úkolu je vidět, kdo ho má na starosti (vyzvedne, odveze, zaplatí).
--  2) Přístup pro chůvy a babičky: jen ke čtení, případně jen k vybraným dětem.
--  3) Sdílení jedné akce odkazem jiným rodičům (bez účtu v Aloizovi).
-- Spusť celé v Supabase > SQL Editor > New query > Run. Jde spustit i opakovaně.
-- Potřebuje už spuštěné rodina.sql.

-- ===== 1) Kdo to vyřeší =====
alter table public.items add column if not exists handler_id text not null default '';  -- člen rodiny, '' = zatím nikdo

-- ===== 2) Přístup v rodině =====
-- role: 'full' = vidí a mění všechno, 'read' = jen se dívá (chůva, babička)
-- kids: koho z rodiny vidí ten, kdo má jen čtení; prázdné = všechny
alter table public.family_members add column if not exists role text not null default 'full';
alter table public.family_members add column if not exists kids text[] not null default '{}';
alter table public.family_invites add column if not exists role text not null default 'full';
alter table public.family_invites add column if not exists kids text[] not null default '{}';

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.family_members where user_id = auth.uid()), 'full')
$$;

-- Vidí přihlášený položky tohoto člena rodiny?
create or replace function public.can_see_member(cid text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select m.role = 'full' or cardinality(m.kids) = 0
      or (cid is not null and (cid = any(m.kids) or coalesce(cid = m.self_child_id, false)))
    from public.family_members m where m.user_id = auth.uid()), true)
$$;

-- Vidí přihlášený tohoto člena v seznamu? (dospělé s účtem vidí vždy, ať je jasné, kdo co vyřeší)
create or replace function public.can_see_person(cid text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_see_member(cid) or exists (select 1 from public.family_members m
    where m.self_child_id = cid and m.family_id = public.my_family())
$$;

-- Vidí přihlášený celou rodinu (i zdroje a soubory)?
create or replace function public.sees_all() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select m.role = 'full' or cardinality(m.kids) = 0
    from public.family_members m where m.user_id = auth.uid()), true)
$$;

-- Pravidla: číst podle přístupu, měnit jen s plným přístupem
drop policy if exists "family children" on public.children;
drop policy if exists "family children read" on public.children;
drop policy if exists "family children add" on public.children;
drop policy if exists "family children change" on public.children;
drop policy if exists "family children delete" on public.children;
create policy "family children read" on public.children for select
  using (family_id = public.my_family() and public.can_see_person(id));
create policy "family children add" on public.children for insert
  with check (family_id = public.my_family() and public.my_role() = 'full');
create policy "family children change" on public.children for update
  using (family_id = public.my_family() and public.my_role() = 'full')
  with check (family_id = public.my_family() and public.my_role() = 'full');
create policy "family children delete" on public.children for delete
  using (family_id = public.my_family() and public.my_role() = 'full');

drop policy if exists "family items" on public.items;
drop policy if exists "family items read" on public.items;
drop policy if exists "family items add" on public.items;
drop policy if exists "family items change" on public.items;
drop policy if exists "family items delete" on public.items;
create policy "family items read" on public.items for select
  using (family_id = public.my_family() and public.can_see_member(child_id));
create policy "family items add" on public.items for insert
  with check (family_id = public.my_family() and public.my_role() = 'full');
create policy "family items change" on public.items for update
  using (family_id = public.my_family() and public.my_role() = 'full')
  with check (family_id = public.my_family() and public.my_role() = 'full');
create policy "family items delete" on public.items for delete
  using (family_id = public.my_family() and public.my_role() = 'full');

drop policy if exists "family sources" on public.sources;
drop policy if exists "family sources read" on public.sources;
drop policy if exists "family sources add" on public.sources;
drop policy if exists "family sources change" on public.sources;
drop policy if exists "family sources delete" on public.sources;
create policy "family sources read" on public.sources for select
  using (family_id = public.my_family() and public.sees_all());
create policy "family sources add" on public.sources for insert
  with check (family_id = public.my_family() and public.my_role() = 'full');
create policy "family sources change" on public.sources for update
  using (family_id = public.my_family() and public.my_role() = 'full')
  with check (family_id = public.my_family() and public.my_role() = 'full');
create policy "family sources delete" on public.sources for delete
  using (family_id = public.my_family() and public.my_role() = 'full');

-- Soubory ve zdrojích: číst jen s přístupem k celé rodině, mazat jen s plným přístupem
drop policy if exists "aloiz family files read" on storage.objects;
create policy "aloiz family files read" on storage.objects for select to authenticated
  using (bucket_id = 'sources' and public.in_my_family((storage.foldername(name))[1]) and public.sees_all());
drop policy if exists "aloiz family files delete" on storage.objects;
create policy "aloiz family files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'sources' and public.in_my_family((storage.foldername(name))[1]) and public.my_role() = 'full');

-- Vzít si úkol na starost (nebo ho pustit). Smí i ten, kdo má jen čtení, např. babička „vyzvednu Emu“.
create or replace function public.take_item(item text, take boolean) returns text
language plpgsql security definer set search_path = public as $$
declare me_child text; f uuid := public.my_family(); cur text; nxt text;
begin
  select self_child_id into me_child from public.family_members where user_id = auth.uid();
  if f is null or coalesce(me_child, '') = '' then raise exception 'no_self'; end if;
  select handler_id into cur from public.items where id = item and family_id = f and public.can_see_member(child_id);
  if not found then raise exception 'not_allowed'; end if;
  nxt := case when take then me_child when cur = me_child then '' else cur end;
  update public.items set handler_id = nxt where id = item;
  return nxt;
end $$;

-- Pozvánka s druhem přístupu (stará verze bez parametrů se nahradí)
drop function if exists public.create_invite();
create or replace function public.create_invite(r text default 'full', k text[] default '{}') returns text
language plpgsql security definer set search_path = public as $$
declare tok text;
begin
  if auth.uid() is null then raise exception 'login'; end if;
  if public.my_role() <> 'full' or r not in ('full', 'read') then raise exception 'not_allowed'; end if;
  insert into public.family_invites (family_id, created_by, role, kids)
    values (public.ensure_family(auth.uid()), auth.uid(), r, case when r = 'read' then coalesce(k, '{}') else '{}' end)
    returning token into tok;
  return tok;
end $$;

drop function if exists public.invite_info(text);
create or replace function public.invite_info(tok text)
returns table (inviter text, valid boolean, already boolean, role text)
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(m.display_name, ''), ''),
         i.used_by is null and i.expires_at > now(),
         i.family_id = (select family_id from public.family_members where user_id = auth.uid()),
         i.role
  from public.family_invites i
  left join public.family_members m on m.user_id = i.created_by
  where i.token = tok
$$;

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
  update public.family_members set family_id = inv.family_id, role = inv.role, kids = inv.kids, joined_at = now() where user_id = me;
  update public.family_invites set used_by = me, used_at = now() where token = tok;
  if others = 0 then delete from public.families where id = old; end if;
  return inv.family_id;
end $$;

create or replace function public.leave_family() returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); old uuid; f uuid; others int;
begin
  if me is null then raise exception 'login'; end if;
  old := public.ensure_family(me);
  select count(*) into others from public.family_members where family_id = old and user_id <> me;
  if others = 0 then return old; end if;
  insert into public.families default values returning id into f;
  update public.family_members set family_id = f, self_child_id = null, role = 'full', kids = '{}', joined_at = now() where user_id = me;
  delete from public.member_names where user_id = me;
  return f;
end $$;

-- Změnit přístup jiného dospělého v rodině (jen s plným přístupem)
create or replace function public.set_member_access(u uuid, r text, k text[]) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family();
begin
  if public.my_role() <> 'full' or u = auth.uid() or r not in ('full', 'read') then raise exception 'not_allowed'; end if;
  update public.family_members set role = r, kids = case when r = 'read' then coalesce(k, '{}') else '{}' end
    where user_id = u and family_id = f;
  if not found then raise exception 'not_allowed'; end if;
end $$;

-- Odebrat dospělého z rodiny: dostane novou prázdnou rodinu, společné záznamy zůstanou
create or replace function public.remove_member(u uuid) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family(); nf uuid;
begin
  if public.my_role() <> 'full' or u = auth.uid() then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.family_members where user_id = u and family_id = f) then raise exception 'not_allowed'; end if;
  insert into public.families default values returning id into nf;
  update public.family_members set family_id = nf, self_child_id = null, role = 'full', kids = '{}', joined_at = now() where user_id = u;
  delete from public.member_names where user_id = u;
end $$;

-- ===== 3) Sdílení jedné akce odkazem =====
create table if not exists public.item_shares (
  token text primary key default encode(gen_random_bytes(12), 'hex'),
  item_id text not null unique references public.items on delete cascade,
  family_id uuid references public.families on delete cascade,
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.item_shares enable row level security;
drop policy if exists "family shares read" on public.item_shares;
create policy "family shares read" on public.item_shares for select using (family_id = public.my_family() and public.my_role() = 'full');
revoke all on public.item_shares from authenticated, anon;
grant select on public.item_shares to authenticated;
grant all on public.item_shares to service_role;

create or replace function public.share_item(item text) returns text
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family(); tok text;
begin
  if f is null or public.my_role() <> 'full' then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.items where id = item and family_id = f) then raise exception 'not_allowed'; end if;
  insert into public.item_shares (item_id, family_id, created_by) values (item, f, auth.uid()) on conflict (item_id) do nothing;
  select token into tok from public.item_shares where item_id = item;
  return tok;
end $$;

create or replace function public.unshare_item(item text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.my_role() <> 'full' then raise exception 'not_allowed'; end if;
  delete from public.item_shares where item_id = item and family_id = public.my_family();
end $$;

grant execute on function public.my_role(), public.can_see_member(text), public.can_see_person(text), public.sees_all(),
  public.take_item(text, boolean), public.create_invite(text, text[]), public.invite_info(text), public.join_family(text),
  public.leave_family(), public.set_member_access(uuid, text, text[]), public.remove_member(uuid),
  public.share_item(text), public.unshare_item(text) to authenticated;

notify pgrst, 'reload schema';
