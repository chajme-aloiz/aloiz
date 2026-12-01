-- Položka pro všechny děti („Děti“ ve výběru Pro koho), 1. 12. 2026
-- items.for_kids: událost nebo úkol patří všem dětem v rodině (child_id je pak prázdné).
alter table public.items add column if not exists for_kids boolean not null default false;
