-- Aloiz: zápisy ve společné kronice může upravit a smazat každý dospělý s plným přístupem (29. 12. 2026).
-- Spusť celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
-- Osobní deníky se nemění. Babička nebo chůva jen se čtením dál upraví a smaže jen svoje zápisy.

-- Smí přihlášený zápis upravit a smazat? Svůj vždy, ve společné kronice každý dospělý s plným přístupem, který ji vidí.
create or replace function public.can_edit_chronicle_entry(author uuid, cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_see_chronicle(cid) and (author = auth.uid()
    or (public.my_role() = 'full' and exists (select 1 from public.chronicles c where c.id = cid and c.shared)))
$$;

-- Stejné pravidlo pro mazání fotek zápisu
create or replace function public.owns_chronicle_file(eid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.chronicle_entries e where e.id::text = eid and public.can_edit_chronicle_entry(e.user_id, e.chronicle_id))
$$;

drop policy if exists "chronicle entries change" on public.chronicle_entries;
create policy "chronicle entries change" on public.chronicle_entries for update to authenticated
  using (public.can_edit_chronicle_entry(user_id, chronicle_id))
  with check (public.can_edit_chronicle_entry(user_id, chronicle_id));
drop policy if exists "chronicle entries delete" on public.chronicle_entries;
create policy "chronicle entries delete" on public.chronicle_entries for delete to authenticated
  using (public.can_edit_chronicle_entry(user_id, chronicle_id));

revoke execute on function public.can_edit_chronicle_entry(uuid, uuid) from public, anon;
grant execute on function public.can_edit_chronicle_entry(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
