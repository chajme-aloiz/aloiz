-- Aloiz: střídavá péče (druhý rodič z jiné domácnosti).
-- Dítě může být společné dvěma rodinám: obě vidí a mění jeho události a úkoly,
-- ale každá rodina má dál své vlastní členy, úkoly a nastavení.
-- Spusť celé v Supabase > SQL Editor > New query > Run. Jde spustit i opakovaně.
-- Potřebuje už spuštěné rodina.sql a spoluprace.sql.

-- Které dítě je společné s kterou další rodinou (domovská rodina dítěte je children.family_id)
create table if not exists public.child_shares (
  child_id text not null references public.children on delete cascade,
  family_id uuid not null references public.families on delete cascade,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  primary key (child_id, family_id)
);
create index if not exists child_shares_family_idx on public.child_shares (family_id);
alter table public.child_shares enable row level security;
revoke all on public.child_shares from anon, authenticated;
grant all on public.child_shares to service_role;

-- Je to společné dítě mé rodiny s jinou domácností (ať už je u nás doma, nebo nám ho nasdíleli)?
create or replace function public.my_kid(cid text) returns boolean
language sql stable security definer set search_path = public as $$
  select cid is not null and exists (select 1 from public.child_shares s join public.children c on c.id = s.child_id
    where s.child_id = cid and (s.family_id = public.my_family() or c.family_id = public.my_family()))
$$;

-- Pravidla: společné dítě a jeho položky vidí a mění obě domácnosti
drop policy if exists "family children read" on public.children;
create policy "family children read" on public.children for select
  using ((family_id = public.my_family() and public.can_see_person(id)) or (public.my_kid(id) and public.can_see_member(id)));
drop policy if exists "family children change" on public.children;
create policy "family children change" on public.children for update
  using ((family_id = public.my_family() or public.my_kid(id)) and public.my_role() = 'full')
  with check ((family_id = public.my_family() or public.my_kid(id)) and public.my_role() = 'full');
-- Smazat dítě smí jen jeho domovská rodina (druhá domácnost ho jen přestane sdílet)

drop policy if exists "family items read" on public.items;
create policy "family items read" on public.items for select
  using ((family_id = public.my_family() or public.my_kid(child_id)) and public.can_see_member(child_id));
drop policy if exists "family items change" on public.items;
create policy "family items change" on public.items for update
  using ((family_id = public.my_family() or public.my_kid(child_id)) and public.my_role() = 'full')
  with check ((family_id = public.my_family() or public.my_kid(child_id)) and public.my_role() = 'full');
drop policy if exists "family items delete" on public.items;
create policy "family items delete" on public.items for delete
  using ((family_id = public.my_family() or public.my_kid(child_id)) and public.my_role() = 'full');

-- Zdroj (fotka lístku, e-mail) u položky společného dítěte vidí i druhá domácnost
drop policy if exists "shared kid sources read" on public.sources;
create policy "shared kid sources read" on public.sources for select
  using (public.sees_all() and exists (select 1 from public.items i where i.source_id = sources.id and public.my_kid(i.child_id)));
drop policy if exists "aloiz shared kid files read" on storage.objects;
create policy "aloiz shared kid files read" on storage.objects for select to authenticated
  using (bucket_id = 'sources' and public.sees_all() and exists (select 1 from public.items i
    where i.source_id::text = (storage.foldername(name))[2] and public.my_kid(i.child_id)));

-- Společné děti a s kým: u domovské rodiny jména dospělých z druhé domácnosti a naopak
create or replace function public.coparent_kids()
returns table (child_id text, family_id uuid, home boolean, names text)
language sql stable security definer set search_path = public as $$
  select s.child_id, s.family_id, true,
         coalesce((select string_agg(nullif(m.display_name, ''), ', ') from public.family_members m where m.family_id = s.family_id and m.role = 'full'), '')
    from public.child_shares s join public.children c on c.id = s.child_id
    where c.family_id = public.my_family()
  union all
  select s.child_id, s.family_id, false,
         coalesce((select string_agg(nullif(m.display_name, ''), ', ') from public.family_members m where m.family_id = c.family_id and m.role = 'full'), '')
    from public.child_shares s join public.children c on c.id = s.child_id
    where s.family_id = public.my_family()
$$;

-- Pozvánka: 'full' partner, 'read' chůva/babička, 'coparent' druhý rodič z jiné domácnosti (jen vybrané děti)
create or replace function public.create_invite(r text default 'full', k text[] default '{}') returns text
language plpgsql security definer set search_path = public as $$
declare tok text; f uuid;
begin
  if auth.uid() is null then raise exception 'login'; end if;
  if public.my_role() <> 'full' or r not in ('full', 'read', 'coparent') then raise exception 'not_allowed'; end if;
  f := public.ensure_family(auth.uid());
  if r = 'coparent' then
    -- jen děti, které jsou doma v mé rodině, a ne dospělí s účtem
    if coalesce(cardinality(k), 0) = 0 or exists (select 1 from unnest(k) x
        where not exists (select 1 from public.children c where c.id = x and c.family_id = f)
           or exists (select 1 from public.family_members m where m.self_child_id = x)) then
      raise exception 'not_allowed';
    end if;
  end if;
  insert into public.family_invites (family_id, created_by, role, kids)
    values (f, auth.uid(), r, case when r in ('read', 'coparent') then coalesce(k, '{}') else '{}' end)
    returning token into tok;
  return tok;
end $$;

drop function if exists public.invite_info(text);
create or replace function public.invite_info(tok text)
returns table (inviter text, valid boolean, already boolean, role text, kid_names text)
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(m.display_name, ''), ''),
         i.used_by is null and i.expires_at > now(),
         i.family_id = (select family_id from public.family_members where user_id = auth.uid()),
         i.role,
         case when i.role = 'coparent' then coalesce((select string_agg(c.name, ', ') from public.children c
           where c.id = any(i.kids) and c.family_id = i.family_id), '') else '' end
  from public.family_invites i
  left join public.family_members m on m.user_id = i.created_by
  where i.token = tok
$$;

-- Připojit se. Druhý rodič zůstává ve své rodině, jen k ní přibudou společné děti.
create or replace function public.join_family(tok text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv public.family_invites; me uuid := auth.uid(); old uuid; others int;
begin
  if me is null then raise exception 'login'; end if;
  select * into inv from public.family_invites where token = tok for update;
  if not found or inv.used_by is not null or inv.expires_at < now() then raise exception 'invite_invalid'; end if;
  old := public.ensure_family(me);
  if inv.role = 'coparent' then
    if old = inv.family_id or public.my_role() <> 'full' then raise exception 'not_allowed'; end if;
    insert into public.child_shares (child_id, family_id, created_by)
      select c.id, old, inv.created_by from public.children c where c.id = any(inv.kids) and c.family_id = inv.family_id
      on conflict do nothing;
    update public.family_invites set used_by = me, used_at = now() where token = tok;
    return old;
  end if;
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

-- Přestat sdílet dítě s jednou domácností. Obě domácnosti si nechají všechno, co je u dítěte
-- zapsané, ať to zapsal kdokoli: druhá domácnost dostane vlastní kopii dítěte se všemi jeho
-- událostmi a úkoly a domovská rodina kopie toho, co zapsala druhá domácnost.
create or replace function public.release_child(cid text, fam uuid) returns void
language plpgsql security definer set search_path = public as $$
declare nid text; owner uuid; home uuid; howner uuid;
begin
  if not exists (select 1 from public.child_shares where child_id = cid and family_id = fam) then return; end if;
  select family_id, user_id into home, howner from public.children where id = cid;
  select coalesce((select user_id from public.family_members where family_id = home order by joined_at limit 1), howner) into howner;
  select user_id into owner from public.family_members where family_id = fam order by joined_at limit 1;
  if owner is not null then
    nid := encode(gen_random_bytes(8), 'hex');
    insert into public.children (id, user_id, family_id, name, cls, school, nicks, color)
      select nid, owner, fam, name, cls, school, nicks, color from public.children where id = cid;
    -- a) Co zapsali ostatní (domovská rodina, případně další domácnosti): kopie do druhé domácnosti
    insert into public.items
      select (jsonb_populate_record(null::public.items, to_jsonb(i) || jsonb_build_object(
        'id', substr(md5(i.id || nid), 1, 20), 'family_id', fam, 'child_id', nid, 'user_id', owner, 'source_id', null,
        'parent_id', case when exists (select 1 from public.items p where p.id = i.parent_id and p.child_id = cid and p.family_id <> fam)
                          then substr(md5(i.parent_id || nid), 1, 20) else '' end))).*
      from public.items i where i.child_id = cid and i.family_id <> fam
      on conflict (id) do nothing;
    -- b) Co zapsala druhá domácnost: kopie domovské rodině, originál zůstane druhé domácnosti u její kopie dítěte
    insert into public.items
      select (jsonb_populate_record(null::public.items, to_jsonb(i) || jsonb_build_object(
        'id', substr(md5(i.id || cid || nid), 1, 20), 'family_id', home, 'user_id', howner, 'source_id', null,
        'parent_id', case when exists (select 1 from public.items p where p.id = i.parent_id and p.child_id = cid and p.family_id = fam)
                          then substr(md5(i.parent_id || cid || nid), 1, 20) else i.parent_id end))).*
      from public.items i where i.child_id = cid and i.family_id = fam
      on conflict (id) do nothing;
    -- úkol druhé domácnosti navázaný na akci domovské rodiny (např. „odvézt na plavání“) se naváže na kopii
    update public.items i set parent_id = substr(md5(i.parent_id || nid), 1, 20)
      where i.family_id = fam and i.parent_id <> '' and exists (select 1 from public.items p where p.id = i.parent_id and p.child_id = cid and p.family_id <> fam);
    update public.items set child_id = nid where child_id = cid and family_id = fam;
    update public.member_names set child_id = nid where child_id = cid and user_id in (select user_id from public.family_members where family_id = fam);
    update public.family_members set kids = array_replace(kids, cid, nid) where family_id = fam;
    update public.school_links set child_id = nid where child_id = cid and user_id in (select user_id from public.family_members where family_id = fam);
  end if;
  delete from public.child_shares where child_id = cid and family_id = fam;
end $$;
revoke execute on function public.release_child(text, uuid) from public, anon, authenticated;

create or replace function public.unshare_child(cid text, fam uuid) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family();
begin
  if f is null or fam is null or public.my_role() <> 'full' then raise exception 'not_allowed'; end if;
  -- domovská rodina přestane sdílet s druhou, nebo druhá domácnost sama odejde
  if not (fam = f or exists (select 1 from public.children where id = cid and family_id = f)) then raise exception 'not_allowed'; end if;
  perform public.release_child(cid, fam);
end $$;

-- Před zrušením posledního účtu rodiny: druhé domácnosti si nechají své kopie společných dětí
create or replace function public.release_family_kids(fam uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  for s in select cs.child_id, cs.family_id from public.child_shares cs join public.children c on c.id = cs.child_id where c.family_id = fam loop
    perform public.release_child(s.child_id, s.family_id);
  end loop;
end $$;
revoke execute on function public.release_family_kids(uuid) from public, anon, authenticated;
grant execute on function public.release_child(text, uuid), public.release_family_kids(uuid) to service_role;

-- Spojit dva stejné členy: i když jeden z nich je společné dítě od druhé domácnosti
create or replace function public.merge_members(keep text, drop_id text) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family();
begin
  if f is null or keep = drop_id or public.my_role() <> 'full' then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.children where id = drop_id and family_id = f) then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.children where id = keep and (family_id = f or public.my_kid(keep))) then raise exception 'not_allowed'; end if;
  if exists (select 1 from public.child_shares where child_id = drop_id) then raise exception 'not_allowed'; end if;
  update public.items set child_id = keep where child_id = drop_id and family_id = f;
  update public.family_members set self_child_id = keep where self_child_id = drop_id and family_id = f;
  update public.family_members set kids = array_replace(kids, drop_id, keep) where family_id = f;
  update public.school_links set child_id = keep where child_id = drop_id;
  delete from public.member_names where child_id = drop_id;
  delete from public.children where id = drop_id and family_id = f;
end $$;

grant execute on function public.my_kid(text), public.coparent_kids(), public.create_invite(text, text[]),
  public.invite_info(text), public.join_family(text), public.unshare_child(text, uuid), public.merge_members(text, text) to authenticated;

notify pgrst, 'reload schema';
