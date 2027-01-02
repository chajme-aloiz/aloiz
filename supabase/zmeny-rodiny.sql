-- Změny v rodině bez ztráty dat (2. 1. 2027, nálezy 1–8 a 23 z úplné kontroly).
-- Odchod, odebrání, připojení, zrušení účtu, spojení členů a konec sdílení dítěte.
-- Bezpečné spustit opakovaně. Supabase > SQL Editor > New query > vložit > Run.

-- Chůva nebo babička má při připojení k cizí rodině svoji vlastní rodinu odloženou stranou a po odchodu se do ní vrátí
alter table public.family_members add column if not exists home_family uuid references public.families(id) on delete set null;
alter table public.family_members add column if not exists home_self text;

-- Záznam dítěte z odložené rodiny (třeba ze školy) patří do té rodiny, ne do té, kde je člověk na návštěvě
create or replace function public.set_family() returns trigger
language plpgsql security definer set search_path = public as $$
declare home uuid;
begin
  if new.family_id is null then
    new.family_id := public.ensure_family(coalesce(new.user_id, auth.uid()));
    if to_jsonb(new) ->> 'child_id' is not null then
      select m.home_family into home from public.family_members m join public.children c on c.family_id = m.home_family
        where m.user_id = coalesce(new.user_id, auth.uid()) and c.id = to_jsonb(new) ->> 'child_id';
      if home is not null then new.family_id := home; end if;
    end if;
  end if;
  return new;
end $$;

-- Připomínku smí přepsat jen ten, kdo ji mění; při předání rodině ji dostane nový majitel
create or replace function public.set_item_remind_owner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if coalesce(new.remind, '') not in ('', 'off') then
      new.remind_user_id := case when coalesce(current_setting('aloiz.handover', true), '') = '1' then new.user_id else coalesce(auth.uid(), new.user_id) end;
    else
      new.remind_user_id := null;
    end if;
  elsif new.remind is distinct from old.remind then
    if coalesce(new.remind, '') not in ('', 'off') then
      new.remind_user_id := coalesce(auth.uid(), new.user_id);
    else
      new.remind_user_id := null;
    end if;
  elsif auth.uid() is not null and coalesce(current_setting('aloiz.handover', true), '') <> '1' then
    new.remind_user_id := old.remind_user_id;
  end if;
  return new;
end $$;

-- Rodinu a majitele záznamu mění jen tyhle funkce, nikdy úprava z aplikace (jinak by šlo společné dítě odnést jinam)
create or replace function public.keep_owner() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.family_id := old.family_id;
    new.user_id := old.user_id;
  end if;
  return new;
end $$;
drop trigger if exists keep_owner on public.children;
create trigger keep_owner before update on public.children for each row execute function public.keep_owner();
drop trigger if exists keep_owner on public.items;
create trigger keep_owner before update on public.items for each row execute function public.keep_owner();

-- Tabulky s údaji rodiny. Nový modul se sem dostane sám.
create or replace function public.family_tables(with_user boolean) returns setof text
language sql stable security definer set search_path = public as $$
  select c.table_name::text from information_schema.columns c
    join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name and t.table_type = 'BASE TABLE'
  where c.table_schema = 'public' and c.column_name = 'family_id'
    and c.table_name not in ('family_members', 'family_invites', 'child_shares', 'chronicles')
    and (not with_user or exists (select 1 from information_schema.columns u
      where u.table_schema = 'public' and u.table_name = c.table_name and u.column_name = 'user_id'))
$$;

-- Dospělý s plným přístupem, kterému zůstanou společné záznamy
create or replace function public.family_heir(fam uuid, u uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select user_id from public.family_members where family_id = fam and user_id <> u and role = 'full' order by joined_at limit 1
$$;

-- Společné záznamy člověka „u“ v rodině převezme „heir“. Soukromé zůstanou jeho.
create or replace function public.hand_over(u uuid, fam uuid, heir uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t text; extra text;
begin
  if u is null or fam is null or heir is null or u = heir then return; end if;
  for t in select public.family_tables(true) loop
    extra := case t
      when 'trash' then ' and coalesce(x.item ->> ''is_private'', ''false'') <> ''true'''
      when 'expenses' then ' and not x.private'
      when 'sources' then ' and not (exists (select 1 from public.items i where i.source_id = x.id and i.is_private and i.user_id = $1)
        and not exists (select 1 from public.items i where i.source_id = x.id and not i.is_private))'
      when 'habit_days' then ' and not exists (select 1 from public.habits b where b.id = x.habit_id and b.is_private and b.user_id = $1)'
      else ' and coalesce(to_jsonb(x) ->> ''is_private'', ''false'') <> ''true''' end;
    execute format('update public.%I x set user_id = $3 where x.user_id = $1 and x.family_id = $2', t) || extra using u, fam, heir;
  end loop;
  perform set_config('aloiz.handover', '1', true);
  update public.items set remind_user_id = heir where family_id = fam and remind_user_id = u and not is_private;
  perform set_config('aloiz.handover', '', true);
end $$;

-- Soukromé záznamy jdou s člověkem do jeho rodiny
create or replace function public.take_private(u uuid, fam uuid, dest uuid, self_old text, self_new text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.sources s set family_id = dest where s.user_id = u and s.family_id = fam
    and exists (select 1 from public.items i where i.source_id = s.id and i.is_private and i.user_id = u)
    and not exists (select 1 from public.items i where i.source_id = s.id and not i.is_private);
  update public.items i set family_id = dest, also_ids = '{}',
      child_id = case when i.child_id = self_old then self_new end,
      parent_id = case when exists (select 1 from public.items p where p.id = i.parent_id and p.is_private and p.user_id = u) then i.parent_id else '' end,
      source_id = case when exists (select 1 from public.sources s where s.id = i.source_id and s.family_id = dest) then i.source_id end
    where i.user_id = u and i.family_id = fam and i.is_private;
  if to_regclass('public.trash') is not null then
    update public.trash set family_id = dest, item = item || jsonb_build_object('child_id', case when item ->> 'child_id' = self_old then self_new end, 'also_ids', '[]'::jsonb, 'source_id', null)
      where user_id = u and family_id = fam and item ->> 'is_private' = 'true';
  end if;
  if to_regclass('public.expenses') is not null then
    update public.expenses e set key = null where e.user_id = u and e.family_id = fam and e.private and e.key is not null
      and exists (select 1 from public.expenses o where o.family_id = dest and o.key = e.key);
    update public.expenses set family_id = dest where user_id = u and family_id = fam and private;
  end if;
  if to_regclass('public.habits') is not null and self_new is not null then
    update public.habit_days d set family_id = dest from public.habits b
      where b.id = d.habit_id and b.user_id = u and b.family_id = fam and b.is_private;
    update public.habits set family_id = dest, child_id = self_new where user_id = u and family_id = fam and is_private;
  end if;
end $$;

-- Všechno z jedné rodiny do druhé (kdo byl doma sám a připojuje se natrvalo)
create or replace function public.move_family(fam uuid, dest uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if fam is null or dest is null or fam = dest then return; end if;
  if to_regclass('public.expenses') is not null then
    -- Stejný pohyb z výpisu v obou rodinách: zůstanou oba, jen druhý přestane hlídat opakované nahrání
    update public.expenses e set key = null where e.family_id = fam and e.key is not null
      and exists (select 1 from public.expenses o where o.family_id = dest and o.key = e.key);
  end if;
  if to_regclass('public.expense_rules') is not null then
    delete from public.expense_rules r where r.family_id = fam and r.key = 'limit:' || fam
      and exists (select 1 from public.expense_rules o where o.family_id = dest and o.key = 'limit:' || dest);
    update public.expense_rules r set key = split_part(r.key, ':', 1) || ':' || dest
      where r.family_id = fam and r.key in ('limit:' || fam, 'cats:' || fam)
        and not exists (select 1 from public.expense_rules o where o.family_id = dest and o.key = split_part(r.key, ':', 1) || ':' || dest);
  end if;
  for t in select public.family_tables(false) loop
    execute format('update public.%I set family_id = $2 where family_id = $1', t) using fam, dest;
  end loop;
  -- Střídavá péče: z druhé domácnosti se stává jedna rodina, sdílení mezi nimi končí
  delete from public.child_shares s using public.children c where c.id = s.child_id and c.family_id = dest and s.family_id in (fam, dest);
  insert into public.child_shares (child_id, family_id, created_by)
    select child_id, dest, created_by from public.child_shares where family_id = fam on conflict do nothing;
  delete from public.child_shares where family_id = fam;
end $$;

-- Kopie člena „Já“ do jiné rodiny
create or replace function public.copy_self(u uuid, cid text, dest uuid) returns text
language plpgsql security definer set search_path = public as $$
declare nid text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
begin
  insert into public.children select (jsonb_populate_record(null::public.children, to_jsonb(c)
      || jsonb_build_object('id', nid, 'user_id', u, 'family_id', dest))).* from public.children c where c.id = cid;
  return case when found then nid end;
end $$;

-- Člověk opouští rodinu: společné nechá, soukromé si vezme a vrátí se do své odložené rodiny, nebo začne s novou
create or replace function public.depart_family(u uuid, heir uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare m public.family_members; dest uuid; self text;
begin
  select * into m from public.family_members where user_id = u for update;
  if m.home_family is not null then
    dest := m.home_family; self := m.home_self;
  else
    insert into public.families default values returning id into dest;
    self := public.copy_self(u, m.self_child_id, dest);
  end if;
  perform public.take_private(u, m.family_id, dest, m.self_child_id, self);
  perform public.hand_over(u, m.family_id, heir);
  delete from public.member_names where user_id = u and child_id in (select id from public.children where family_id = m.family_id);
  -- Vlastní přihlášení do školy zůstane jemu, děti rodiny už ale nestahuje
  if to_regclass('public.timetables') is not null then
    update public.timetables set link_id = null where link_id in (select id from public.school_links where user_id = u)
      and child_id in (select id from public.children where family_id = m.family_id);
  end if;
  update public.school_links set child_id = null where user_id = u and child_id in (select id from public.children where family_id = m.family_id);
  update public.family_members set family_id = dest, self_child_id = self, role = 'full', kids = '{}', joined_at = now(), home_family = null, home_self = null
    where user_id = u;
  return dest;
end $$;

-- Bez rodiče s plným přístupem rodina nezůstane: kdo má jen čtení, vrátí se k sobě a záznamy drží „owner“
create or replace function public.evict_readers(fam uuid, owner uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r uuid;
begin
  for r in select user_id from public.family_members where family_id = fam and user_id <> owner loop
    perform public.depart_family(r, owner);
  end loop;
end $$;

create or replace function public.leave_family() returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); old uuid; heir uuid;
begin
  if me is null then raise exception 'login'; end if;
  old := public.ensure_family(me);
  heir := public.family_heir(old, me);
  if heir is null then perform public.evict_readers(old, me); return old; end if;
  return public.depart_family(me, heir);
end $$;

create or replace function public.remove_member(u uuid) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family();
begin
  if public.my_role() <> 'full' or u = auth.uid() then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.family_members where user_id = u and family_id = f) then raise exception 'not_allowed'; end if;
  perform public.depart_family(u, auth.uid());
end $$;

create or replace function public.join_family(tok text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv public.family_invites; me uuid := auth.uid(); old uuid; self text; mine text; free text; heir uuid;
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
  -- Kdo je teď ve společné rodině, nejdřív z ní odejde jen se svým; potom je doma sám
  heir := public.family_heir(old, me);
  if heir is not null then old := public.depart_family(me, heir); else perform public.evict_readers(old, me); end if;
  if old <> inv.family_id then
    select self_child_id into self from public.family_members where user_id = me;
    if inv.role = 'read' then
      -- Jen čtení: vlastní děti a záznamy zůstanou stranou v odložené rodině, sem přijde jen „Já“
      update public.family_members set family_id = inv.family_id, role = 'read', kids = inv.kids, joined_at = now(),
          home_family = old, home_self = self, self_child_id = public.copy_self(me, self, inv.family_id)
        where user_id = me returning self_child_id into self;
    else
      perform public.move_family(old, inv.family_id);
      update public.family_members set family_id = inv.family_id, role = inv.role, kids = inv.kids, joined_at = now(), home_family = null, home_self = null
        where user_id = me;
      delete from public.families where id = old;
    end if;
    select color into mine from public.children where id = self and family_id = inv.family_id;
    if found then
      if exists (select 1 from public.children where family_id = inv.family_id and id <> self and upper(color) = upper(mine)) then
        select x.c into free from unnest(array['#FB5555','#FB966F','#FC9A94','#FBDB59','#CEE472','#6ACBBD','#96E2C8','#7CAEFC','#7ECEFC','#A797FC','#D785FC','#FDB1E4'])
            with ordinality as x(c, n)
          where not exists (select 1 from public.children k where k.family_id = inv.family_id and k.id <> self and upper(k.color) = x.c)
          order by x.n limit 1;
      end if;
      update public.children set color = coalesce(free, color), adult = coalesce(adult, true) where id = self;
    end if;
  end if;
  update public.family_invites set used_by = me, used_at = now() where token = tok;
  return inv.family_id;
end $$;

-- Konec sdílení dítěte: každá domácnost dostane kopii toho, co zapsala ta druhá. Soukromé záznamy nikdy.
create or replace function public.release_child(cid text, fam uuid) returns void
language plpgsql security definer set search_path = public as $$
declare nid text; owner uuid; home uuid; howner uuid; t text;
begin
  if not exists (select 1 from public.child_shares where child_id = cid and family_id = fam) then return; end if;
  select family_id, user_id into home, howner from public.children where id = cid;
  select coalesce((select user_id from public.family_members where family_id = home order by role = 'full' desc, joined_at limit 1), howner) into howner;
  select user_id into owner from public.family_members where family_id = fam order by role = 'full' desc, joined_at limit 1;
  if owner is not null then
    perform set_config('aloiz.handover', '1', true); -- připomínky kopií patří tomu, komu kopie
    nid := public.copy_self(owner, cid, fam);
    -- a) Co zapsali ostatní (domovská rodina, případně další domácnosti): kopie do druhé domácnosti
    insert into public.items
      select (jsonb_populate_record(null::public.items, to_jsonb(i) || jsonb_build_object(
        'id', substr(md5(i.id || nid), 1, 20), 'family_id', fam, 'child_id', nid, 'user_id', owner, 'source_id', null,
        'also_ids', (select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from unnest(array_append(i.also_ids, i.child_id)) x
          where exists (select 1 from public.children c where c.id = x and c.family_id = fam)),
        'parent_id', case when exists (select 1 from public.items p where p.id = i.parent_id and (p.child_id = cid or cid = any(p.also_ids)) and p.family_id <> fam and not p.is_private)
                          then substr(md5(i.parent_id || nid), 1, 20) else '' end))).*
      from public.items i where (i.child_id = cid or cid = any(i.also_ids)) and i.family_id <> fam and not i.is_private
      on conflict (id) do nothing;
    -- b) Co zapsala druhá domácnost: kopie domovské rodině, originál zůstane druhé domácnosti u její kopie dítěte
    insert into public.items
      select (jsonb_populate_record(null::public.items, to_jsonb(i) || jsonb_build_object(
        'id', substr(md5(i.id || cid || nid), 1, 20), 'family_id', home, 'child_id', cid, 'user_id', howner, 'source_id', null,
        'also_ids', (select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from unnest(array_append(i.also_ids, i.child_id)) x
          where x <> cid and exists (select 1 from public.children c where c.id = x and c.family_id = home)),
        'parent_id', case when exists (select 1 from public.items p where p.id = i.parent_id and (p.child_id = cid or cid = any(p.also_ids)) and p.family_id = fam and not p.is_private)
                          then substr(md5(i.parent_id || cid || nid), 1, 20)
                          when exists (select 1 from public.items p where p.id = i.parent_id and p.family_id = home and not p.is_private) then i.parent_id else '' end))).*
      from public.items i where (i.child_id = cid or cid = any(i.also_ids)) and i.family_id = fam and not i.is_private
      on conflict (id) do nothing;
    -- úkol druhé domácnosti navázaný na akci domovské rodiny (např. „odvézt na plavání“) se naváže na kopii
    update public.items i set parent_id = substr(md5(i.parent_id || nid), 1, 20)
      where i.family_id = fam and i.parent_id <> '' and exists (select 1 from public.items p where p.id = i.parent_id and (p.child_id = cid or cid = any(p.also_ids)) and p.family_id <> fam and not p.is_private);
    update public.items set also_ids = array_replace(also_ids, cid, nid) where family_id = fam and cid = any(also_ids);
    for t in select f.x from public.family_tables(false) f(x) where exists (select 1 from information_schema.columns c
        where c.table_schema = 'public' and c.table_name = f.x and c.column_name = 'child_id') loop
      execute format('update public.%I set child_id = $2 where child_id = $1 and family_id = $3', t) using cid, nid, fam;
    end loop;
    update public.member_names set child_id = nid where child_id = cid and user_id in (select user_id from public.family_members where family_id = fam);
    update public.family_members set kids = array_replace(kids, cid, nid) where family_id = fam;
    update public.school_links set child_id = nid where child_id = cid and user_id in (select user_id from public.family_members where family_id = fam);
    perform set_config('aloiz.handover', '', true);
  end if;
  delete from public.child_shares where child_id = cid and family_id = fam;
end $$;

-- Rodina končí: společné děti si obě strany rozdělí, ať dítě patří sem, nebo do druhé domácnosti
create or replace function public.release_family_kids(fam uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  for s in select cs.child_id, cs.family_id from public.child_shares cs join public.children c on c.id = cs.child_id
      where c.family_id = fam or cs.family_id = fam loop
    perform public.release_child(s.child_id, s.family_id);
  end loop;
end $$;

-- Před zrušením účtu (volá jen server): co je společné, zůstane rodině. Co po něm zbude, smaže se s účtem.
create or replace function public.prepare_account_delete(u uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m public.family_members; heir uuid; t text; f uuid; fams uuid[] := '{}'; more uuid[];
begin
  select * into m from public.family_members where user_id = u;
  if m.user_id is not null then
    heir := public.family_heir(m.family_id, u);
    if heir is null then
      perform public.evict_readers(m.family_id, u);
      perform public.release_family_kids(m.family_id);
    end if;
    if m.home_family is not null then perform public.release_family_kids(m.home_family); end if;
  end if;
  for t in select public.family_tables(true) loop
    execute format('select coalesce(array_agg(distinct family_id), ''{}'') from public.%I where user_id = $1 and family_id is not null', t) into more using u;
    fams := fams || more;
  end loop;
  for f in select distinct unnest(fams) loop
    perform public.hand_over(u, f, public.family_heir(f, u));
  end loop;
end $$;

-- Spojení dvou členů: převede se všechno, co k nim patří
create or replace function public.merge_members(keep text, drop_id text) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family(); t text;
begin
  if f is null or keep = drop_id or public.my_role() <> 'full' then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.children where id = drop_id and family_id = f) then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.children where id = keep and (family_id = f or public.my_kid(keep))) then raise exception 'not_allowed'; end if;
  if exists (select 1 from public.child_shares where child_id = drop_id) then raise exception 'not_allowed'; end if;
  update public.items set child_id = keep where child_id = drop_id;
  update public.items set also_ids = array(select distinct x from unnest(array_replace(also_ids, drop_id, keep)) x where x is distinct from child_id)
    where family_id = f and (drop_id = any(also_ids) or keep = any(also_ids));
  if to_regclass('public.pocket_accounts') is not null then
    -- Kapesné mají oba: platí nastavení toho, kdo zůstává, a pohyby se sečtou
    if exists (select 1 from public.pocket_accounts where child_id = keep and family_id = f) then
      delete from public.pocket_accounts where child_id = drop_id and family_id = f;
    end if;
    update public.pocket_moves d set key = d.key || ':' || d.id where d.child_id = drop_id and d.key is not null
      and exists (select 1 from public.pocket_moves k where k.child_id = keep and k.family_id = d.family_id and k.key = d.key);
  end if;
  if to_regclass('public.timetables') is not null then
    update public.timetables set child_id = keep where child_id = drop_id and not exists (select 1 from public.timetables where child_id = keep);
  end if;
  for t in select x from public.family_tables(false) x where x <> 'items' and exists (select 1 from information_schema.columns c
      where c.table_schema = 'public' and c.table_name = x and c.column_name = 'child_id') loop
    execute format('update public.%I set child_id = $1 where child_id = $2', t) using keep, drop_id;
  end loop;
  if to_regclass('public.trash') is not null then
    update public.trash set item = item || jsonb_build_object('child_id', keep) where family_id = f and item ->> 'child_id' = drop_id;
  end if;
  update public.family_members set self_child_id = keep where self_child_id = drop_id and family_id = f;
  update public.family_members set kids = array(select distinct x from unnest(array_replace(kids, drop_id, keep)) x) where family_id = f and drop_id = any(kids);
  update public.school_links set child_id = keep where child_id = drop_id;
  delete from public.member_names where child_id = drop_id;
  delete from public.children where id = drop_id and family_id = f;
end $$;

-- Vnitřní funkce nejdou volat z aplikace
do $$ declare fn text; begin
  foreach fn in array array['family_tables(boolean)', 'family_heir(uuid, uuid)', 'hand_over(uuid, uuid, uuid)', 'take_private(uuid, uuid, uuid, text, text)',
      'move_family(uuid, uuid)', 'copy_self(uuid, text, uuid)', 'depart_family(uuid, uuid)', 'evict_readers(uuid, uuid)', 'release_child(text, uuid)',
      'release_family_kids(uuid)', 'prepare_account_delete(uuid)'] loop
    execute 'revoke all on function public.' || fn || ' from public, anon, authenticated';
    execute 'grant execute on function public.' || fn || ' to service_role';
  end loop;
end $$;
grant execute on function public.join_family(text), public.leave_family(), public.remove_member(uuid), public.merge_members(text, text) to authenticated;

-- Fotky a dokumenty zůstanou rodině i po odchodu toho, kdo je nahrál
drop policy if exists "aloiz family source files read" on storage.objects;
create policy "aloiz family source files read" on storage.objects for select to authenticated
  using (bucket_id = 'sources' and public.sees_all() and exists (select 1 from public.sources s
    where s.id::text = (storage.foldername(name))[2] and s.family_id = public.my_family()));
drop policy if exists "aloiz family source files delete" on storage.objects;
create policy "aloiz family source files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'sources' and public.my_role() = 'full' and exists (select 1 from public.sources s
    where s.id::text = (storage.foldername(name))[2] and s.family_id = public.my_family()));

-- Jednorázová oprava: záznamy lidí, kteří z rodiny odešli dřív, převezme rodič, který v ní zůstal
do $$ declare t text; r record; begin
  for t in select public.family_tables(true) loop
    for r in execute format('select distinct x.user_id u, x.family_id f, m.family_id own, m.self_child_id self
        from public.%I x join public.family_members m on m.user_id = x.user_id
        where x.family_id is not null and x.family_id <> m.family_id and x.family_id is distinct from m.home_family', t) loop
      if public.family_heir(r.f, r.u) is not null then
        perform public.take_private(r.u, r.f, r.own, null, r.self);
        perform public.hand_over(r.u, r.f, public.family_heir(r.f, r.u));
      end if;
    end loop;
  end loop;
end $$;

notify pgrst, 'reload schema';
