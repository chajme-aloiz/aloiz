-- Aloiz: Hlídač termínů, doklady (24. 12. 2026, zdarma pro všechny).
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
-- Ukládá se jen druh dokladu, komu patří a do kdy platí. Číslo dokladu ani fotka nikdy.
create table if not exists public.family_docs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  family_id uuid,
  child_id text not null references public.children on delete cascade,  -- komu doklad patří
  kind text not null default 'id',               -- id, passport, licence, health, other
  title text not null default '',                -- název, jen u druhu other
  valid_until date not null,                     -- platí do
  remind_months int not null default 2,          -- kolik měsíců předem založit úkol, 0 = nepřipomínat
  task text not null default '',                 -- „id úkolu|platí do“, ke kterému termínu už úkol vznikl
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists family_docs_family_idx on public.family_docs (family_id);
create index if not exists family_docs_child_idx on public.family_docs (child_id);
create index if not exists family_docs_until_idx on public.family_docs (valid_until);
drop trigger if exists set_family on public.family_docs;
create trigger set_family before insert on public.family_docs for each row execute function public.set_family();
alter table public.family_docs enable row level security;
-- Jen dospělí s plným přístupem, chůva a babička s přístupem ke čtení doklady nevidí
drop policy if exists "family docs" on public.family_docs;
create policy "family docs" on public.family_docs for all
  using (family_id = public.my_family() and public.my_role() = 'full')
  with check (family_id = public.my_family() and public.my_role() = 'full');
grant select, insert, update, delete on public.family_docs to authenticated;
grant all on public.family_docs to service_role;

-- Když se člen přesune do společné rodiny (přijatá pozvánka), jeho doklady jdou s ním
create or replace function public.move_family_docs() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.family_docs set family_id = new.family_id where child_id = new.id and family_id is not distinct from old.family_id;
  return new;
end $$;
revoke execute on function public.move_family_docs() from public, anon, authenticated;
drop trigger if exists move_family_docs on public.children;
create trigger move_family_docs after update of family_id on public.children
  for each row when (old.family_id is distinct from new.family_id) execute function public.move_family_docs();

notify pgrst, 'reload schema';
