-- Víc lidí u jednoho záznamu (15. 12. 2026)
-- items.also_ids: další členové rodiny u záznamu (child_id je hlavní člen, u víc lidí první dítě).
-- Záznam vidí i chůva / babička, která má vybraného kteréhokoli z jeho členů,
-- a druhá domácnost (střídavá péče), když je mezi nimi jejich společné dítě.
-- Soubor jde bez obav spustit znovu.

alter table public.items add column if not exists also_ids text[] not null default '{}';

-- Patří záznam společnému dítěti s druhou domácností (hlavní nebo další člen)?
create or replace function public.my_kid_any(cid text, more text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_kid(cid) or exists (select 1 from unnest(coalesce(more, '{}')) x where public.my_kid(x))
$$;

-- Vidí přihlášený záznam některého z jeho členů?
create or replace function public.can_see_any(cid text, more text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_see_member(cid) or exists (select 1 from unnest(coalesce(more, '{}')) x where public.can_see_member(x))
$$;

grant execute on function public.my_kid_any(text, text[]), public.can_see_any(text, text[]) to authenticated;

drop policy if exists "family items read" on public.items;
create policy "family items read" on public.items for select
  using ((family_id = public.my_family() or public.my_kid_any(child_id, also_ids)) and public.can_see_any(child_id, also_ids));
drop policy if exists "family items change" on public.items;
create policy "family items change" on public.items for update
  using ((family_id = public.my_family() or public.my_kid_any(child_id, also_ids)) and public.my_role() = 'full')
  with check ((family_id = public.my_family() or public.my_kid_any(child_id, also_ids)) and public.my_role() = 'full');
drop policy if exists "family items delete" on public.items;
create policy "family items delete" on public.items for delete
  using ((family_id = public.my_family() or public.my_kid_any(child_id, also_ids)) and public.my_role() = 'full');
