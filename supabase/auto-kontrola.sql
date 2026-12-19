-- Aloiz: nové záznamy v autě ke kontrole (ukážou se v Ke kontrole u svého dokladu, dokud je nepotvrdíš).
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
-- Dosavadní záznamy a záznamy zapsané ručně jsou rovnou zkontrolované (default true), AI ukládá false.
alter table public.car_log add column if not exists checked boolean not null default true;
alter table public.car_log add column if not exists approval_required boolean not null default false;

notify pgrst, 'reload schema';
