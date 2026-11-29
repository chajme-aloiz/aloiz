-- Aloiz: hlídání nevyřízených úkolů před akcí a nedělní přehled týdne.
-- Spusťte v Supabase > SQL Editor > New query > Run. Jde spustit i opakovaně.
alter table public.profiles add column if not exists pending_on boolean not null default true;
alter table public.profiles add column if not exists pending_time text not null default '18:00';
alter table public.profiles add column if not exists weekly_on boolean not null default true;
alter table public.profiles add column if not exists weekly_time text not null default '18:00';
