-- Aloiz: platby, podpisy a odškrtávání opakovaných úkolů po jednotlivých termínech.
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit i opakovaně.

-- Druh úkolu: '' obecný, 'pay' platba, 'sign' podepsat a vrátit
alter table public.items add column if not exists kind text not null default '';
-- Platba: {amount, currency, account, vs, msg}
alter table public.items add column if not exists pay jsonb not null default '{}';
-- Opakovaný úkol (např. plavky každé úterý): termíny, které jsou už hotové / sbalené
alter table public.items add column if not exists done_dates text[] not null default '{}';

-- Ať Data API hned ví o nových sloupcích
notify pgrst, 'reload schema';
