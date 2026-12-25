-- Aloiz: Hlídač termínů, zdraví (25. 12. 2026): prohlídky, zubař a očkování dětí i dospělých.
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
-- Spouští se po hlidac-terminu.sql. Datum narození se neukládá, jen věk, ke kterému se termín vztahuje.
alter table public.family_docs add column if not exists age int not null default 0;   -- „v 7 letech“, 0 = bez věku
-- Kdy člověk souhlasil s ukládáním údajů o zdraví (prázdné = nesouhlasil nebo souhlas odvolal)
alter table public.profiles add column if not exists health_ok timestamptz;

-- Zdravotní termín smí založit jen ten, kdo dal souhlas
drop policy if exists "health consent" on public.family_docs;
create policy "health consent" on public.family_docs as restrictive for insert to authenticated
  with check (kind not in ('checkup', 'dentist', 'gyn', 'vaccine', 'care')
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.health_ok is not null));

notify pgrst, 'reload schema';
