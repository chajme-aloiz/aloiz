-- Aloiz: automatycke overeni ceskych vozidel podle VIN z Registru silnicnich vozidel.
-- Spustit po auto.sql a auto-vin.sql; lze spustit opakovane.
alter table public.cars add column if not exists registry_country text not null default 'OTHER';
alter table public.cars add column if not exists registry_pcv text;
alter table public.cars add column if not exists registry_checked_at timestamptz;
alter table public.cars add column if not exists registry_attempted_at timestamptz;
alter table public.cars add column if not exists registry_status text not null default 'pending';

create table if not exists public.car_registry_open_data_state (
  source text primary key check (source in ('vehicles', 'inspections')),
  filename text not null,
  dataset_date date,
  imported_at timestamptz not null default now()
);
alter table public.car_registry_open_data_state enable row level security;
revoke all on public.car_registry_open_data_state from anon, authenticated;
grant all on public.car_registry_open_data_state to service_role;

notify pgrst, 'reload schema';
