-- Aloiz: Koš smazaných záznamů (Hledání > Koš, Nastavení > Koš). Smazaný záznam tu zůstane 30 dní a jde obnovit.
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
create table if not exists public.trash (
  id text primary key,                                   -- id smazaného záznamu
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  family_id uuid,
  item jsonb not null,                                   -- celý záznam, jak byl uložený
  deleted_at timestamptz not null default now()
);
create index if not exists trash_family_idx on public.trash (family_id, deleted_at desc);
drop trigger if exists set_family on public.trash;
create trigger set_family before insert on public.trash for each row execute function public.set_family();
alter table public.trash enable row level security;
drop policy if exists "family trash" on public.trash;
create policy "family trash" on public.trash for all
  using (family_id = public.my_family()) with check (family_id = public.my_family());
drop policy if exists "private trash owner" on public.trash;
create policy "private trash owner" on public.trash as restrictive for all to authenticated
  using ((item->>'is_private') is distinct from 'true' or user_id = auth.uid())
  with check ((item->>'is_private') is distinct from 'true' or user_id = auth.uid());
grant select, insert, update, delete on public.trash to authenticated;
grant all on public.trash to service_role;

notify pgrst, 'reload schema';
