-- Opravy z úplné kontroly, nález 34: záznam jde zapsat jen ke členovi vlastní rodiny nebo ke společnému dítěti.
-- Dřív stačilo znát tajné označení cizího dítěte a záznam se ukázal jeho rodině. Jde spustit opakovaně.

-- Smí přihlášený zapsat záznam rodiny fam ke členovi kid? Neznámý člen (ještě neuložený nebo smazaný) nikomu nic neukáže.
create or replace function public.can_write_kid(kid text, fam uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.children c where c.id = kid
    and c.family_id is distinct from fam and c.family_id is distinct from public.my_family())
    or kid = any(public.my_kids())
$$;
revoke all on function public.can_write_kid(text, uuid) from public, anon;
grant execute on function public.can_write_kid(text, uuid) to authenticated, service_role;

-- Kontroluje jen zápisy z apky. Server a vlastní funkce databáze (odchod z rodiny, spojení členů) pravidla řeší samy.
create or replace function public.check_item_kids() returns trigger
language plpgsql set search_path = public as $$
declare kid text; had text[] := '{}';
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  -- Kdo u záznamu už byl, tomu zůstane: změna názvu nebo odškrtnutí nesmí spadnout kvůli starším údajům
  select array_append(coalesce(i.also_ids, '{}'::text[]), i.child_id) into had from public.items i where i.id = new.id;
  foreach kid in array array_append(coalesce(new.also_ids, '{}'::text[]), new.child_id) loop
    if kid is not null and not coalesce(kid = any(had), false) and not public.can_write_kid(kid, new.family_id) then
      raise exception 'not_my_kid' using errcode = '42501';
    end if;
  end loop;
  return new;
end $$;

-- Jméno začíná na z, ať běží až po set_family, které doplní rodinu
drop trigger if exists zz_item_kids_insert on public.items;
create trigger zz_item_kids_insert before insert on public.items for each row execute function public.check_item_kids();
drop trigger if exists zz_item_kids_update on public.items;
create trigger zz_item_kids_update before update of child_id, also_ids on public.items for each row
  when (old.child_id is distinct from new.child_id or old.also_ids is distinct from new.also_ids) execute function public.check_item_kids();

-- Stará pravidla z doby před společnou rodinou, nahradila je pravidla „family“ (rodina.sql je ruší, na čisté databázi zůstávala)
drop policy if exists "own sources" on public.sources;
drop policy if exists "aloiz own files read" on storage.objects;
drop policy if exists "aloiz own files delete" on storage.objects;
