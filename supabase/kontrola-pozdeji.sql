-- Aloiz: všechno, co Aloiz vyčte, se uloží hned. Záznam jen dostane značku „ke kontrole“ (tečka v seznamu).
-- Spusťte v Supabase > SQL Editor > New query > Run. Jde spustit i opakovaně.

-- Prázdné = zkontrolováno. Jinak: new (nový záznam), dup (možná už v kalendáři je),
-- change:<co se změnilo> (Aloiz upravil uložený záznam), cancel nebo cancel:YYYY-MM-DD (podle zprávy zrušeno, čeká na potvrzení).
alter table public.items add column if not exists review text not null default '';

-- Ať Data API hned ví o novém sloupci
notify pgrst, 'reload schema';
