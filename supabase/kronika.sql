-- Aloiz: Kronika, rodinný a osobní deník po dnech (22. 12. 2026, tarif Zlatá klasika a vyšší).
-- Spusť celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.

-- ===== Kroniky =====
-- kind: 'family' = výchozí Naše rodina (jedna v rodině), 'diary' = výchozí Můj deník (jeden na účet), '' = vlastní.
-- Prázdný název u výchozích doplní aplikace podle jazyka.
create table if not exists public.chronicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade, -- kdo ji založil a spravuje
  family_id uuid,
  name text not null default '' check (char_length(name) <= 80),
  kind text not null default '' check (kind in ('', 'family', 'diary')),
  shared boolean not null default false,        -- false = osobní, vidí ji jen user_id
  everyone boolean not null default false,      -- společná: všichni dospělí s plným přístupem
  viewers uuid[] not null default '{}',         -- společná: vybrané účty (i babička nebo chůva jen se čtením)
  created_at timestamptz not null default now(),
  check (kind <> 'diary' or not shared),
  check (kind <> 'family' or shared)
);
create index if not exists chronicles_family_idx on public.chronicles (family_id);
create index if not exists chronicles_user_idx on public.chronicles (user_id);
create unique index if not exists chronicles_one_family on public.chronicles (family_id) where kind = 'family';
create unique index if not exists chronicles_one_diary on public.chronicles (user_id) where kind = 'diary';
drop trigger if exists set_family on public.chronicles;
create trigger set_family before insert on public.chronicles for each row execute function public.set_family();

-- ===== Zápisy =====
create table if not exists public.chronicle_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade, -- autor
  chronicle_id uuid not null references public.chronicles on delete cascade,
  day date not null,
  title text not null default '' check (char_length(title) <= 200),
  body text not null default '' check (char_length(body) <= 20000),
  place text not null default '' check (char_length(place) <= 200),
  people text[] not null default '{}',          -- kdo u toho byl (children.id)
  item_id text not null default '',             -- z kterého záznamu kalendáře vznikl (items.id)
  photos jsonb not null default '[]'            -- [{path, thumb}], nejvýš 5 (podle tarifu 1 nebo 5)
    check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists chronicle_entries_day_idx on public.chronicle_entries (chronicle_id, day);
create index if not exists chronicle_entries_user_idx on public.chronicle_entries (user_id);

-- Vidí přihlášený tuto kroniku? Osobní jen její majitel, společnou jen vybraní z téže rodiny.
create or replace function public.can_see_chronicle(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.chronicles c where c.id = cid and (
    (not c.shared and c.user_id = auth.uid())
    or (c.shared and c.family_id = public.my_family()
      and (c.user_id = auth.uid() or auth.uid() = any(c.viewers) or (c.everyone and public.my_role() = 'full')))))
$$;

-- Fotka patří k zápisu (druhá část cesty = id zápisu): vidí ji ten, kdo vidí zápis
create or replace function public.can_see_chronicle_file(eid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.chronicle_entries e where e.id::text = eid and public.can_see_chronicle(e.chronicle_id))
$$;
-- Smí přihlášený zápis upravit a smazat? Svůj vždy, ve společné kronice každý dospělý s plným přístupem, který ji vidí.
create or replace function public.can_edit_chronicle_entry(author uuid, cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_see_chronicle(cid) and (author = auth.uid()
    or (public.my_role() = 'full' and exists (select 1 from public.chronicles c where c.id = cid and c.shared)))
$$;
create or replace function public.owns_chronicle_file(eid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.chronicle_entries e where e.id::text = eid and public.can_edit_chronicle_entry(e.user_id, e.chronicle_id))
$$;

-- Založí (když chybí) výchozí společnou kroniku rodiny a osobní deník přihlášeného
create or replace function public.chronicle_defaults() returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); f uuid;
begin
  if me is null then raise exception 'login'; end if;
  f := public.ensure_family(me);
  insert into public.chronicles (user_id, family_id, kind) values (me, f, 'diary') on conflict do nothing;
  if public.my_role() = 'full' then
    insert into public.chronicles (user_id, family_id, kind, shared, everyone) values (me, f, 'family', true, true) on conflict do nothing;
  end if;
end $$;

-- ===== Kdo co smí =====
alter table public.chronicles enable row level security;
drop policy if exists "chronicles read" on public.chronicles;
create policy "chronicles read" on public.chronicles for select to authenticated using (
  (not shared and user_id = auth.uid())
  or (shared and family_id = public.my_family()
    and (user_id = auth.uid() or auth.uid() = any(viewers) or (everyone and public.my_role() = 'full'))));
drop policy if exists "chronicles add" on public.chronicles;
create policy "chronicles add" on public.chronicles for insert to authenticated with check (
  user_id = auth.uid() and family_id = public.my_family() and (not shared or public.my_role() = 'full'));
-- Nastavení kroniky mění ten, kdo ji založil; u výchozí Naše rodina každý dospělý s plným přístupem
drop policy if exists "chronicles change" on public.chronicles;
create policy "chronicles change" on public.chronicles for update to authenticated
  using ((not shared and user_id = auth.uid())
    or (shared and family_id = public.my_family() and (user_id = auth.uid()
      or (kind = 'family' and public.my_role() = 'full' and (everyone or auth.uid() = any(viewers))))));
-- Smazat jde jen vlastní založená kronika, ve které nemá zápis nikdo jiný
create or replace function public.chronicle_only_mine(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.chronicle_entries e where e.chronicle_id = cid and e.user_id <> auth.uid())
$$;
drop policy if exists "chronicles delete" on public.chronicles;
create policy "chronicles delete" on public.chronicles for delete to authenticated
  using (user_id = auth.uid() and kind = '' and public.chronicle_only_mine(id));
-- Kdo ji založil, druh a jestli je společná, se z aplikace změnit nedá (jen název a kdo ji vidí)
revoke all on public.chronicles from anon, authenticated;
grant select, delete on public.chronicles to authenticated;
grant insert (name, shared, everyone, viewers) on public.chronicles to authenticated;
grant update (name, everyone, viewers) on public.chronicles to authenticated;
grant all on public.chronicles to service_role;

alter table public.chronicle_entries enable row level security;
drop policy if exists "chronicle entries read" on public.chronicle_entries;
create policy "chronicle entries read" on public.chronicle_entries for select to authenticated
  using (public.can_see_chronicle(chronicle_id));
drop policy if exists "chronicle entries add" on public.chronicle_entries;
create policy "chronicle entries add" on public.chronicle_entries for insert to authenticated
  with check (user_id = auth.uid() and public.can_see_chronicle(chronicle_id));
drop policy if exists "chronicle entries change" on public.chronicle_entries;
create policy "chronicle entries change" on public.chronicle_entries for update to authenticated
  using (public.can_edit_chronicle_entry(user_id, chronicle_id))
  with check (public.can_edit_chronicle_entry(user_id, chronicle_id));
drop policy if exists "chronicle entries delete" on public.chronicle_entries;
create policy "chronicle entries delete" on public.chronicle_entries for delete to authenticated
  using (public.can_edit_chronicle_entry(user_id, chronicle_id));
revoke all on public.chronicle_entries from anon, authenticated;
grant select, delete on public.chronicle_entries to authenticated;
grant insert (id, chronicle_id, day, title, body, place, people, item_id, photos) on public.chronicle_entries to authenticated;
grant update (chronicle_id, day, title, body, place, people, photos, updated_at) on public.chronicle_entries to authenticated;
grant all on public.chronicle_entries to service_role;

-- ===== Fotky: soukromé úložiště, cesta <účet>/<zápis>/<soubor>.jpg =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chronicle', 'chronicle', false, 3145728, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];
drop policy if exists "aloiz chronicle read" on storage.objects;
create policy "aloiz chronicle read" on storage.objects for select to authenticated
  using (bucket_id = 'chronicle' and ((storage.foldername(name))[1] = auth.uid()::text
    or public.can_see_chronicle_file((storage.foldername(name))[2])));
drop policy if exists "aloiz chronicle add" on storage.objects;
create policy "aloiz chronicle add" on storage.objects for insert to authenticated
  with check (bucket_id = 'chronicle' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "aloiz chronicle delete" on storage.objects;
create policy "aloiz chronicle delete" on storage.objects for delete to authenticated
  using (bucket_id = 'chronicle' and ((storage.foldername(name))[1] = auth.uid()::text
    or public.owns_chronicle_file((storage.foldername(name))[2])));

-- ===== Změny v rodině a zrušení účtu =====
-- Společné kroniky, které odcházející založil, předá někomu, kdo je vidí. Osobních se to netýká.
create or replace function public.hand_over_chronicles(u uuid, f uuid) returns void
language sql security definer set search_path = public as $$
  update public.chronicles c set user_id = h.user_id
  from public.chronicles c2, lateral (
    select m.user_id from public.family_members m
    where m.family_id = f and m.user_id <> u and (m.user_id = any(c2.viewers) or (c2.everyone and m.role = 'full'))
    order by (m.role = 'full') desc, m.joined_at limit 1) h
  where c2.id = c.id and c.user_id = u and c.shared and c.family_id = f;
$$;

-- Účet přešel do jiné rodiny (připojení, odchod, odebrání): osobní deník jde s ním, společné kroniky zůstanou rodině.
-- Kroniku, kterou v rodině nikdo jiný nevidí, si vezme s sebou; v nové rodině ji uvidí jen on, dokud sám nevybere další lidi.
create or replace function public.chronicles_on_family_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.family_id = old.family_id then return new; end if;
  perform public.hand_over_chronicles(new.user_id, old.family_id);
  update public.chronicles set viewers = array_remove(viewers, new.user_id)
    where family_id = old.family_id and new.user_id = any(viewers);
  update public.chronicles set family_id = new.family_id where user_id = new.user_id and not shared;
  delete from public.chronicles c where c.family_id = old.family_id and c.user_id = new.user_id and c.kind = 'family'
    and not exists (select 1 from public.chronicle_entries e where e.chronicle_id = c.id);
  update public.chronicles set family_id = new.family_id, everyone = false, viewers = '{}', kind = ''
    where family_id = old.family_id and user_id = new.user_id and shared;
  return new;
end $$;
drop trigger if exists chronicles_on_family_change on public.family_members;
create trigger chronicles_on_family_change after update of family_id on public.family_members
  for each row execute function public.chronicles_on_family_change();

-- Zrušení účtu: zápisy ve společných kronikách zůstanou rodině (převezme je, kdo kroniku spravuje), osobní deník se smaže s účtem.
create or replace function public.release_chronicles(u uuid) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid;
begin
  select family_id into f from public.family_members where user_id = u;
  if f is null then return; end if;
  perform public.hand_over_chronicles(u, f);
  update public.chronicle_entries e set user_id = c.user_id from public.chronicles c
    where c.id = e.chronicle_id and e.user_id = u and c.shared and c.family_id = f and c.user_id <> u;
end $$;

-- Všechny soubory účtu v úložišti Kroniky, které po zrušení účtu nemají zůstat (mimo zápisy předané rodině)
create or replace function public.chronicle_files_to_delete(u uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(o.name), '{}') from storage.objects o
  left join public.chronicle_entries e on e.id::text = (storage.foldername(o.name))[2]
  where o.bucket_id = 'chronicle'
    and ((e.id is null and (storage.foldername(o.name))[1] = u::text) or e.user_id = u)
$$;

revoke execute on function public.hand_over_chronicles(uuid, uuid), public.release_chronicles(uuid),
  public.chronicle_files_to_delete(uuid) from public, anon, authenticated;
grant execute on function public.release_chronicles(uuid), public.chronicle_files_to_delete(uuid) to service_role;
revoke execute on function public.chronicle_defaults(), public.can_see_chronicle(uuid), public.can_see_chronicle_file(text),
  public.can_edit_chronicle_entry(uuid, uuid), public.owns_chronicle_file(text), public.chronicle_only_mine(uuid) from public, anon;
grant execute on function public.chronicle_defaults(), public.can_see_chronicle(uuid), public.can_see_chronicle_file(text),
  public.can_edit_chronicle_entry(uuid, uuid), public.owns_chronicle_file(text), public.chronicle_only_mine(uuid) to authenticated;

-- ===== Noční záloha fotek =====
-- Záloha (soukromý repozitář) sem napíše otisk jednorázového klíče a /api/backup/photos jí podle něj vydá odkazy na fotky.
create table if not exists public.backup_tokens (
  hash text primary key,
  expires_at timestamptz not null default now() + interval '1 hour'
);
alter table public.backup_tokens enable row level security;
revoke all on public.backup_tokens from anon, authenticated;
grant all on public.backup_tokens to service_role;

notify pgrst, 'reload schema';
