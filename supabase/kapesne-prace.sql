-- Aloiz: Kapesné – práce za odměnu a odkaz pro dítě (30. 12. 2026). Potřebuje kapesne.sql a kapesne-trezor.sql.
-- Spusť celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže a žádnou částku nezmění.

-- ===== Práce, za které dítě dostane odměnu =====
create table if not exists public.pocket_chores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  family_id uuid,
  child_id text not null references public.children on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  amount numeric(12,2) not null check (amount > 0),
  repeat boolean not null default true,         -- false = jen jednou, po splnění zmizí
  created_at timestamptz not null default now()
);
create index if not exists pocket_chores_family_idx on public.pocket_chores (family_id);
create index if not exists pocket_chores_kid_idx on public.pocket_chores (child_id);
create index if not exists pocket_chores_user_idx on public.pocket_chores (user_id);

-- job = potvrzená práce (odměna v extra, název v note, peníze se zatím nehnuly), reward = odměny vyplacené mimo den kapesného.
-- jobs = které práce tahle výplata zaplatila. Když se výplata smaže, práce zase čekají.
alter table public.pocket_moves add column if not exists jobs uuid[];
alter table public.pocket_moves drop constraint if exists pocket_moves_kind_check;
alter table public.pocket_moves add constraint pocket_moves_kind_check check (kind in ('pay', 'in', 'out', 'int', 'lock', 'unlock', 'move', 'job', 'reward'));

-- ===== Odkaz pro dítě: /kapesne/<kód>, jen ke čtení. Prázdné = žádný odkaz. =====
alter table public.pocket_accounts add column if not exists share text check (share ~ '^[a-f0-9]{32}$');
create unique index if not exists pocket_accounts_share_idx on public.pocket_accounts (share);

-- Vidí a mění jen dospělí s plným přístupem k rodině
drop trigger if exists set_family on public.pocket_chores;
create trigger set_family before insert on public.pocket_chores for each row execute function public.set_family();
alter table public.pocket_chores enable row level security;
drop policy if exists "pocket" on public.pocket_chores;
create policy "pocket" on public.pocket_chores for all to authenticated
  using (family_id = public.my_family() and public.my_role() = 'full') with check (family_id = public.my_family() and public.my_role() = 'full');
revoke all on public.pocket_chores from anon;
grant select, insert, update, delete on public.pocket_chores to authenticated;
grant all on public.pocket_chores to service_role;

-- Přesun člena do společné rodiny: práce jdou s ním
create or replace function public.move_pocket() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.pocket_accounts set family_id = new.family_id where child_id = new.id and family_id is not distinct from old.family_id;
  update public.pocket_moves set family_id = new.family_id where child_id = new.id and family_id is not distinct from old.family_id;
  update public.pocket_goals set family_id = new.family_id where child_id = new.id and family_id is not distinct from old.family_id;
  update public.pocket_chores set family_id = new.family_id where child_id = new.id and family_id is not distinct from old.family_id;
  return new;
end $$;
revoke execute on function public.move_pocket() from public, anon, authenticated;

notify pgrst, 'reload schema';
