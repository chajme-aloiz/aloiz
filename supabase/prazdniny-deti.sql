-- Aloiz: okres školy u každého dítěte (jarní prázdniny, když děti chodí do škol v různých okresech).
-- Spusťte v Supabase > SQL Editor > New query > Run. Jde spustit i opakovaně.

-- Okres školy („Jihlava“, „Praha 15“), "none" = bez jarních prázdnin, "" = podle Nastavení
alter table public.children add column if not exists district text not null default '';

-- Ať Data API hned ví o novém sloupci
notify pgrst, 'reload schema';
