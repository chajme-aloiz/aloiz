-- Aloiz: Kapesné – trezor a banka zvlášť (30. 12. 2026). Potřebuje kapesne.sql.
-- Spusť celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže a žádnou částku nezmění.

-- Kolik z kapesného jde do trezoru (do banky = to_bank, zbytek na ruku)
alter table public.pocket_accounts add column if not exists to_stash numeric(12,2) not null default 0 check (to_stash >= 0);
-- Změna peněz v trezoru (amount = změna v bance, cash = do ruky)
alter table public.pocket_moves add column if not exists stash numeric(12,2) not null default 0;
-- Nový druh pohybu: move = přesun mezi trezorem a bankou
alter table public.pocket_moves drop constraint if exists pocket_moves_kind_check;
alter table public.pocket_moves add constraint pocket_moves_kind_check check (kind in ('pay', 'in', 'out', 'int', 'lock', 'unlock', 'move'));

notify pgrst, 'reload schema';
