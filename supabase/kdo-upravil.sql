-- Aloiz: kdo úkol nebo událost naposledy upravil a kdo úkol vyřídil (kdo ho zadal, je v user_id a created_ms).
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
alter table public.items add column if not exists edited_by uuid references auth.users on delete set null;
alter table public.items add column if not exists edited_at timestamptz;
alter table public.items add column if not exists done_by uuid references auth.users on delete set null;
alter table public.items add column if not exists done_at timestamptz;

-- Zapisuje databáze sama. Jen u změn přímo z aplikace (role authenticated): server si autora doplní sám (lib/item-author.ts)
-- a hromadné přesuny (spojení členů, odchod z rodiny) úprava nejsou. Proto záměrně bez security definer.
create or replace function public.set_item_author() returns trigger
language plpgsql set search_path = public as $$
declare
  -- Co není úprava obsahu: vyřízení, vlastní připomínka, kontrola po AI a vnitřní údaje
  skip text[] := array['id','user_id','family_id','created_ms','source','source_id','review','remind','remind_user_id','handler_id',
    'done','done_dates','edited_by','edited_at','done_by','done_at'];
begin
  if current_user = 'authenticated' then
    new.edited_by := old.edited_by; new.edited_at := old.edited_at;
    new.done_by := old.done_by; new.done_at := old.done_at;
    if (to_jsonb(new) - skip) is distinct from (to_jsonb(old) - skip) then
      new.edited_by := auth.uid(); new.edited_at := now();
    end if;
    if new.done and not old.done then new.done_by := auth.uid(); new.done_at := now(); end if;
  end if;
  if not new.done then new.done_by := null; new.done_at := null; end if;
  return new;
end $$;
drop trigger if exists items_author on public.items;
create trigger items_author before update on public.items
  for each row execute function public.set_item_author();

notify pgrst, 'reload schema';
