-- Aloiz: modul Auto – VIN, rok výroby a datum koupě auta. Spusťte v Supabase > SQL Editor > Run. Dá se spustit opakovaně.
alter table public.cars add column if not exists vin text not null default '';
alter table public.cars add column if not exists made int;          -- rok výroby
alter table public.cars add column if not exists bought date;       -- kdy jsme auto koupili
notify pgrst, 'reload schema';
