-- Rychlost čtení a práva (úplná kontrola 2. 1. 2027, nálezy 49 a 22). Spouští se až po zmeny-rodiny.sql a soubeh-a-email.sql.
-- Nic nemaže a nemění, kdo co vidí. Jde spustit opakovaně (a je to potřeba po opakovaném spuštění starších souborů).
--
-- Proč: pravidla přístupu se ptala „která je moje rodina“ u každého řádku celé tabulky, takže čtení zpomalovaly
-- i záznamy všech ostatních lidí. Zápis (select my_family()) databáze vyhodnotí jen jednou a záznamy pak najde přes index.
begin;

-- ---------- Indexy ----------
create index if not exists items_child_idx on public.items (child_id);
create index if not exists items_also_idx on public.items using gin (also_ids);
create index if not exists items_source_idx on public.items (source_id);

-- Děti ve střídavé péči, které vidí moje domácnost (stejná podmínka jako my_kid, jen najednou)
create or replace function public.my_kids() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct s.child_id), '{}'::text[])
  from public.child_shares s join public.children c on c.id = s.child_id
  where s.family_id = public.my_family() or c.family_id = public.my_family()
$$;
revoke all on function public.my_kids() from public;
grant execute on function public.my_kids() to anon, authenticated, service_role;

-- Záznamy pro víc lidí, kde je mezi dalšími lidmi dítě ve střídavé péči. Přes číslo záznamu, protože podmínku
-- „also_ids &&“ databáze v pravidlech přístupu přes index nehledá.
create or replace function public.my_kid_items() returns text[]
language plpgsql stable security definer set search_path = public as $$
declare k text[] := public.my_kids();
begin
  if cardinality(k) = 0 then return '{}'; end if;
  return coalesce((select array_agg(i.id) from public.items i where i.also_ids && k), '{}');
end $$;
revoke all on function public.my_kid_items() from public;
grant execute on function public.my_kid_items() to anon, authenticated, service_role;

-- Číslo zdroje ze jména složky, nebo null (aby šlo hledat přes index)
create or replace function public.to_uuid(s text) returns uuid
language sql immutable set search_path = '' as $$
  select case when s ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then s::uuid end
$$;

create or replace function public.source_visible_for_current_user(source_key text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from public.items i
    where i.source_id = public.to_uuid(source_key) and i.is_private and i.user_id is distinct from auth.uid()
  )
$$;

-- ---------- Záznamy ----------
drop policy if exists "family items read" on public.items;
create policy "family items read" on public.items for select using (
  (family_id = (select public.my_family()) or child_id = any ((select public.my_kids())::text[]) or id = any ((select public.my_kid_items())::text[]))
  and ((select public.my_role()) = 'full' or public.can_see_item(child_id, also_ids, for_parents, for_kids)));
drop policy if exists "family items change" on public.items;
create policy "family items change" on public.items for update using (
  (family_id = (select public.my_family()) or child_id = any ((select public.my_kids())::text[]) or id = any ((select public.my_kid_items())::text[]))
  and (select public.my_role()) = 'full')
  with check (
  (family_id = (select public.my_family()) or child_id = any ((select public.my_kids())::text[]) or also_ids && (select public.my_kids()))
  and (select public.my_role()) = 'full');
drop policy if exists "family items delete" on public.items;
create policy "family items delete" on public.items for delete using (
  (family_id = (select public.my_family()) or child_id = any ((select public.my_kids())::text[]) or id = any ((select public.my_kid_items())::text[]))
  and (select public.my_role()) = 'full');

-- ---------- Členové ----------
drop policy if exists "family children read" on public.children;
create policy "family children read" on public.children for select using (
  (family_id = (select public.my_family()) and public.can_see_person(id))
  or (id = any ((select public.my_kids())::text[]) and public.can_see_member(id)));
drop policy if exists "family children change" on public.children;
create policy "family children change" on public.children for update using (
  (family_id = (select public.my_family()) or id = any ((select public.my_kids())::text[])) and (select public.my_role()) = 'full')
  with check ((family_id = (select public.my_family()) or id = any ((select public.my_kids())::text[])) and (select public.my_role()) = 'full');

-- ---------- Zdroje a jejich soubory ----------
drop policy if exists "shared kid sources read" on public.sources;
create policy "shared kid sources read" on public.sources for select using (
  (select public.sees_all()) and id in (select i.source_id from public.items i where i.child_id = any ((select public.my_kids())::text[])));

drop policy if exists "aloiz family source files read" on storage.objects;
create policy "aloiz family source files read" on storage.objects for select to authenticated using (
  bucket_id = 'sources' and (select public.sees_all()) and exists (select 1 from public.sources s
    where s.id = public.to_uuid((storage.foldername(objects.name))[2]) and s.family_id = (select public.my_family())));
drop policy if exists "aloiz family source files delete" on storage.objects;
create policy "aloiz family source files delete" on storage.objects for delete to authenticated using (
  bucket_id = 'sources' and (select public.my_role()) = 'full' and exists (select 1 from public.sources s
    where s.id = public.to_uuid((storage.foldername(objects.name))[2]) and s.family_id = (select public.my_family())));
drop policy if exists "aloiz shared kid files read" on storage.objects;
create policy "aloiz shared kid files read" on storage.objects for select to authenticated using (
  bucket_id = 'sources' and (select public.sees_all()) and exists (select 1 from public.items i
    where i.source_id = public.to_uuid((storage.foldername(objects.name))[2]) and i.child_id = any ((select public.my_kids())::text[])));

-- ---------- Všechna ostatní pravidla v public: stejná podmínka, jen vyhodnocená jednou za dotaz ----------
do $$
declare p record; u text; c text; old_path text := current_setting('search_path');
  re constant text := '(?<!SELECT )((public\.(my_family|my_role|sees_all)|auth\.uid)\(\))';
begin
  -- S prázdnou cestou vypíše databáze jména funkcí i tabulek celá (public.my_family(), auth.uid())
  perform set_config('search_path', '', true);
  for p in select c2.relname t, pol.polname n, pg_get_expr(pol.polqual, pol.polrelid) q, pg_get_expr(pol.polwithcheck, pol.polrelid) w
    from pg_policy pol join pg_class c2 on c2.oid = pol.polrelid join pg_namespace ns on ns.oid = c2.relnamespace where ns.nspname = 'public'
  loop
    u := regexp_replace(p.q, re, '(SELECT \1)', 'g'); c := regexp_replace(p.w, re, '(SELECT \1)', 'g');
    if u is distinct from p.q or c is distinct from p.w then
      execute format('alter policy %I on public.%I', p.n, p.t) || coalesce(' using (' || u || ')', '') || coalesce(' with check (' || c || ')', '');
    end if;
  end loop;
  perform set_config('search_path', old_path, true);
end $$;

-- ---------- Spotřeba Lojzíků (nález 22): člověk smí jen číst a připojit svůj zdroj, ne přepisovat datum ----------
revoke all on public.ai_usage from anon, authenticated;
grant select on public.ai_usage to authenticated;
grant update (source_id) on public.ai_usage to authenticated;

-- ---------- Modul Auto po skončení tarifu (nález 20) ----------
-- Server sem při otevření aplikace zapíše, jestli účet smí auta měnit. Čte to jen databáze, aplikace k tabulce nemůže.
create table if not exists public.module_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  car boolean not null,
  checked_at timestamptz not null default now()
);
alter table public.module_access enable row level security;
revoke all on public.module_access from public, anon, authenticated;
grant all on public.module_access to service_role;

create or replace function public.guard_car_plan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Jen zápis přímo z aplikace; server (přečtené doklady) si tarif hlídá sám
  if auth.uid() is not null and exists (select 1 from public.module_access a where a.user_id = auth.uid() and not a.car) then
    raise exception 'car module needs a plan' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.guard_car_plan() from public, anon, authenticated;
drop trigger if exists guard_car_plan on public.cars;
create trigger guard_car_plan before insert on public.cars for each row execute function public.guard_car_plan();
drop trigger if exists guard_car_plan on public.car_log;
create trigger guard_car_plan before insert on public.car_log for each row execute function public.guard_car_plan();

commit;
