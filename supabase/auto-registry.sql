-- Aloiz: automatycke overeni ceskych vozidel podle VIN z Registru silnicnich vozidel.
-- Spustit po auto.sql a auto-vin.sql; lze spustit opakovane.
alter table public.cars add column if not exists registry_country text not null default 'OTHER';
alter table public.cars add column if not exists registry_checked_at timestamptz;
alter table public.cars add column if not exists registry_attempted_at timestamptz;
alter table public.cars add column if not exists registry_status text not null default 'pending';

notify pgrst, 'reload schema';
