-- Aloiz: prázdniny a státní svátky. Okres školy (kvůli jarním prázdninám) si rodič vybere v Nastavení.
-- Spusťte v Supabase > SQL Editor > New query > Run. Jde spustit i opakovaně.

-- Okres školy („Jihlava“, „Praha 4“), "none" = bez jarních prázdnin, "off" = prázdniny neukazovat, "" = zatím nevybráno
alter table public.profiles add column if not exists district text not null default '';

-- Ať Data API hned ví o novém sloupci
notify pgrst, 'reload schema';
