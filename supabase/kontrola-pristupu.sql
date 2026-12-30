-- Aloiz: zpřísnění přístupu před ostrým vydáním (30. 12. 2026).
-- 1) OPRAVA: chůva nebo babička, která má vidět jen vybrané děti a nemá v rodině nastavené „Já“, viděla všechny.
--    Porovnání s prázdnou hodnotou dalo „nevím“ a to se bralo jako ano.
-- 2) Kdo má v rodině přístup jen ke čtení (chůva, babička), nemůže měnit ani mazat účtenky, předplatné, auta a Koš.
--    V aplikaci ta tlačítka nemá, teď to hlídá i databáze. Koš mu nejde ani číst (může v něm být dítě, které vidět nemá).
-- 3) Stejný člověk si jako „Já“ nemůže nastavit dítě, ke kterému nedostal přístup.
-- 4) E-mail v profilu mění jen server: podle něj se poznávají přeposlané e-maily.
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.

create or replace function public.can_see_member(cid text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select m.role = 'full' or cardinality(m.kids) = 0
      or (cid is not null and (cid = any(m.kids) or coalesce(cid = m.self_child_id, false)))
    from public.family_members m where m.user_id = auth.uid()), true)
$$;

do $$
declare t text;
begin
  foreach t in array array['receipts', 'subs', 'cars', 'car_log'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('drop policy if exists "full only add" on public.%I', t);
    execute format('drop policy if exists "full only change" on public.%I', t);
    execute format('drop policy if exists "full only delete" on public.%I', t);
    execute format('create policy "full only add" on public.%I as restrictive for insert to authenticated with check (public.my_role() = ''full'')', t);
    execute format('create policy "full only change" on public.%I as restrictive for update to authenticated using (public.my_role() = ''full'') with check (public.my_role() = ''full'')', t);
    execute format('create policy "full only delete" on public.%I as restrictive for delete to authenticated using (public.my_role() = ''full'')', t);
  end loop;
  if to_regclass('public.trash') is not null then
    drop policy if exists "full only" on public.trash;
    create policy "full only" on public.trash as restrictive for all to authenticated
      using (public.my_role() = 'full') with check (public.my_role() = 'full');
  end if;
end $$;

create or replace function public.guard_self_child() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user not in ('service_role', 'postgres', 'supabase_admin') and old.role = 'read'
     and new.self_child_id is distinct from old.self_child_id
     and coalesce(new.self_child_id, '') <> '' and not public.can_see_member(new.self_child_id) then
    raise exception 'self_child_id is not visible to this member';
  end if;
  return new;
end $$;
drop trigger if exists guard_self_child on public.family_members;
create trigger guard_self_child before update on public.family_members for each row execute function public.guard_self_child();

create or replace function public.guard_profile_email() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user not in ('service_role', 'postgres', 'supabase_admin')
     and new.email is not null and lower(new.email) <> lower(coalesce(auth.jwt() ->> 'email', ''))
     and (tg_op = 'INSERT' or new.email is distinct from old.email) then
    raise exception 'email can only be set by the server';
  end if;
  return new;
end $$;
drop trigger if exists guard_profile_email on public.profiles;
create trigger guard_profile_email before insert or update on public.profiles for each row execute function public.guard_profile_email();

notify pgrst, 'reload schema';
