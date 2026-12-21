-- Soukromé úkoly a události: autor je vidí, ostatní členové rodiny ne.
-- Spusťte po schema.sql a po SQL souborech rodina.sql, spoluprace.sql a stridava-pece.sql,
-- pokud je používáte. Jde spustit opakovaně.

alter table public.items add column if not exists is_private boolean not null default false;

drop policy if exists "private items owner" on public.items;
create policy "private items owner" on public.items as restrictive for all to authenticated
  using (not is_private or user_id = auth.uid())
  with check (not is_private or user_id = auth.uid());

create or replace function public.source_visible_for_current_user(source_key text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from public.items i
    where i.source_id::text = source_key and i.is_private and i.user_id is distinct from auth.uid()
  )
$$;
revoke execute on function public.source_visible_for_current_user(text) from public, anon;
grant execute on function public.source_visible_for_current_user(text) to authenticated, service_role;

drop policy if exists "private sources owner" on public.sources;
create policy "private sources owner" on public.sources as restrictive for all to authenticated
  using (public.source_visible_for_current_user(id::text))
  with check (public.source_visible_for_current_user(id::text));
drop policy if exists "private source files owner" on storage.objects;
create policy "private source files owner" on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'sources' or public.source_visible_for_current_user((storage.foldername(name))[2]))
  with check (bucket_id <> 'sources' or public.source_visible_for_current_user((storage.foldername(name))[2]));

do $$
begin
  if to_regclass('public.item_shares') is not null then
    execute 'drop policy if exists "private item shares owner" on public.item_shares';
    execute 'create policy "private item shares owner" on public.item_shares as restrictive for select to authenticated
      using (exists (select 1 from public.items i where i.id = item_shares.item_id and not i.is_private))';
  end if;
end $$;

create or replace function public.share_item(item text) returns text
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family(); tok text;
begin
  if f is null or public.my_role() <> 'full' then raise exception 'not_allowed'; end if;
  if to_regclass('public.item_shares') is null then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.items where id = item and family_id = f and not is_private) then raise exception 'not_allowed'; end if;
  insert into public.item_shares (item_id, family_id, created_by) values (item, f, auth.uid()) on conflict (item_id) do nothing;
  select token into tok from public.item_shares where item_id = item;
  return tok;
end $$;
grant execute on function public.share_item(text) to authenticated;

create or replace function public.remove_share_for_private_item() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.is_private and to_regclass('public.item_shares') is not null then
    execute 'delete from public.item_shares where item_id = $1' using new.id;
  end if;
  return new;
end $$;
drop trigger if exists remove_share_for_private_item on public.items;
create trigger remove_share_for_private_item after insert or update on public.items
  for each row execute function public.remove_share_for_private_item();

do $$
begin
  if to_regclass('public.trash') is not null then
    execute 'drop policy if exists "private trash owner" on public.trash';
    execute 'create policy "private trash owner" on public.trash as restrictive for all to authenticated
      using ((item->>''is_private'') is distinct from ''true'' or user_id = auth.uid())
      with check ((item->>''is_private'') is distinct from ''true'' or user_id = auth.uid())';
  end if;
end $$;

notify pgrst, 'reload schema';
