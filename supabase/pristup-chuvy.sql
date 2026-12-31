-- Aloiz: přístup chůvy a babičky (31. 12. 2026).
-- 1) Kdo má v rodině přístup jen ke čtení a nemá vybrané konkrétní lidi, vidí všechny DĚTI, ne i záznamy rodičů.
--    Platí hned i pro pozvánky, které už někdo přijal. Koho rodič vybral zvlášť, toho vidí dál.
-- 2) Úkoly pro rodiče vidí jen ten, kdo má plný přístup. Záznamy pro všechny děti a pro celou rodinu vidí i chůva.
-- 3) Účtenky, předplatné a auto jsou jen pro plný přístup, i pro čtení. Stejně tak původní zprávy a soubory.
-- 4) Kdo se připojí k rodině, dostane barvu, kterou v ní ještě nikdo nemá, a zapíše se jako dospělý.
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.

alter table public.children add column if not exists adult boolean;

-- Dospělý v rodině: nastavený v Rodině, nebo (když to nastavené není) kdokoli s vlastním účtem
create or replace function public.is_adult_member(cid text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select c.adult from public.children c where c.id = cid),
    exists (select 1 from public.family_members m where m.self_child_id = cid))
$$;
revoke execute on function public.is_adult_member(text) from public, anon, authenticated;

create or replace function public.can_see_member(cid text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select m.role = 'full' or (cid is not null and cid <> '' and (
        coalesce(cid = m.self_child_id, false)
        or case when cardinality(m.kids) = 0 then not public.is_adult_member(cid) else cid = any(m.kids) end))
    from public.family_members m where m.user_id = auth.uid()), true)
$$;

-- Celou rodinu (původní zprávy a soubory) vidí jen plný přístup
create or replace function public.sees_all() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select m.role = 'full' from public.family_members m where m.user_id = auth.uid()), true)
$$;

-- Víc lidí u jednoho záznamu (ze skriptu vic-lidi.sql, tady znovu, aby tenhle soubor fungoval i bez něj)
alter table public.items add column if not exists for_parents boolean not null default false;
alter table public.items add column if not exists for_kids boolean not null default false;
alter table public.items add column if not exists also_ids text[] not null default '{}';

create or replace function public.my_kid_any(cid text, more text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_kid(cid) or exists (select 1 from unnest(coalesce(more, '{}')) x where public.my_kid(x))
$$;
create or replace function public.can_see_any(cid text, more text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_see_member(cid) or exists (select 1 from unnest(coalesce(more, '{}')) x where public.can_see_member(x))
$$;
grant execute on function public.my_kid_any(text, text[]), public.can_see_any(text, text[]) to authenticated;

drop policy if exists "family items change" on public.items;
create policy "family items change" on public.items for update
  using ((family_id = public.my_family() or public.my_kid_any(child_id, also_ids)) and public.my_role() = 'full')
  with check ((family_id = public.my_family() or public.my_kid_any(child_id, also_ids)) and public.my_role() = 'full');
drop policy if exists "family items delete" on public.items;
create policy "family items delete" on public.items for delete
  using ((family_id = public.my_family() or public.my_kid_any(child_id, also_ids)) and public.my_role() = 'full');

-- Vidí přihlášený tento záznam? (hlavní člen, další členové, skupina Rodiče / Děti / Celá rodina)
create or replace function public.can_see_item(cid text, more text[], parents boolean, all_kids boolean) returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() = 'full' or coalesce(all_kids, false)
    or (not coalesce(parents, false) and public.can_see_any(cid, more))
$$;
grant execute on function public.can_see_item(text, text[], boolean, boolean) to authenticated;

drop policy if exists "family items read" on public.items;
create policy "family items read" on public.items for select
  using ((family_id = public.my_family() or public.my_kid_any(child_id, also_ids))
    and public.can_see_item(child_id, also_ids, for_parents, for_kids));

do $$
declare t text;
begin
  foreach t in array array['receipts', 'subs', 'cars', 'car_log'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('drop policy if exists "full only read" on public.%I', t);
    execute format('create policy "full only read" on public.%I as restrictive for select to authenticated using (public.my_role() = ''full'')', t);
  end loop;
end $$;

-- Chůvy a babičky, které už v rodině jsou, zapsat jako dospělé (co rodič nastavil sám, zůstává)
update public.children c set adult = true
  where c.adult is null and exists (select 1 from public.family_members m where m.self_child_id = c.id and m.role = 'read');

-- Připojit se k rodině: navíc proti dřívějšku volná barva a zápis jako dospělý
create or replace function public.join_family(tok text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv public.family_invites; me uuid := auth.uid(); old uuid; others int; self text; mine text; free text;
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
  update public.family_members set family_id = inv.family_id, role = inv.role, kids = inv.kids, joined_at = now()
    where user_id = me returning self_child_id into self;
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
  update public.family_invites set used_by = me, used_at = now() where token = tok;
  if others = 0 then delete from public.families where id = old; end if;
  return inv.family_id;
end $$;
grant execute on function public.join_family(text) to authenticated;

notify pgrst, 'reload schema';
