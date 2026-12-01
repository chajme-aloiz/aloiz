-- Dospělý / Dítě u členů rodiny a úkoly pro rodiče (1. 12. 2026)
-- children.adult: true = dospělý, false = dítě, null = určí Aloiz (Já a připojení rodiče jsou dospělí, ostatní děti)
alter table public.children add column if not exists adult boolean;
-- items.for_parents: úkol pro rodiče (všechny dospělé). child_id pak říká, kterého dítěte se týká.
alter table public.items add column if not exists for_parents boolean not null default false;
