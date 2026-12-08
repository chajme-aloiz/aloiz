-- Aloiz: šifrování zdrojů klíčem uživatele (původní e-maily, zprávy, fotky a PDF).
-- Spusť celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
--
-- Co přidá:
--  * tabulku "enc_keys": veřejné klíče zařízení uživatele (soukromý klíč zůstává jen v zařízení, sem se nedostane)
--  * u zdroje sloupec "enc": zabalený klíč a zašifrovaný text (sloupce body a note pak zůstávají prázdné)

create table if not exists public.enc_keys (
  id text primary key,                                   -- náhodné id klíče, vytvoří ho aplikace
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  pub jsonb not null,                                    -- veřejný klíč RSA-OAEP (JWK)
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create index if not exists enc_keys_user_idx on public.enc_keys (user_id, last_seen desc);
alter table public.enc_keys enable row level security;
drop policy if exists "own keys" on public.enc_keys;
create policy "own keys" on public.enc_keys for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.enc_keys to authenticated;
grant all on public.enc_keys to service_role;

alter table public.sources add column if not exists enc jsonb;

-- Ať Data API hned ví o nové tabulce a sloupci
notify pgrst, 'reload schema';
