-- Osobní připomínky u sdílených rodinných záznamů.
-- Spusťte jednou v Supabase > SQL Editor. Bezpečné spustit znovu.

alter table public.items
  add column if not exists remind_user_id uuid references auth.users on delete set null;

-- U starších připomínek je jejich autor nejlepší dostupný údaj o tom, kdo je nastavil.
update public.items set remind_user_id = user_id
  where remind_user_id is null and remind not in ('', 'off');

create or replace function public.set_item_remind_owner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if coalesce(new.remind, '') not in ('', 'off') then
      new.remind_user_id := coalesce(auth.uid(), new.user_id);
    else
      new.remind_user_id := null;
    end if;
  elsif new.remind is distinct from old.remind then
    if coalesce(new.remind, '') not in ('', 'off') then
      new.remind_user_id := coalesce(auth.uid(), new.user_id);
    else
      new.remind_user_id := null;
    end if;
  elsif auth.uid() is not null then
    new.remind_user_id := old.remind_user_id;
  end if;
  return new;
end $$;

drop trigger if exists items_remind_owner_insert on public.items;
create trigger items_remind_owner_insert before insert on public.items
  for each row execute function public.set_item_remind_owner();
drop trigger if exists items_remind_owner_update on public.items;
create trigger items_remind_owner_update before update of remind, remind_user_id on public.items
  for each row execute function public.set_item_remind_owner();

notify pgrst, 'reload schema';
