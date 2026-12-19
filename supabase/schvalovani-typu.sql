-- Aloiz: samostatné nastavení ukládání a schvalování každého rozpoznaného typu.
-- Spusťte v Supabase SQL Editoru po schema.sql, uctenky-kontrola.sql,
-- predplatne-sluzby.sql a auto-kontrola.sql. Lze spustit opakovaně.
alter table public.profiles add column if not exists approval_types text[] not null default '{}';
alter table public.inbox add column if not exists approval boolean not null default false;
alter table public.items add column if not exists review text not null default '';
alter table if exists public.receipts add column if not exists approval_required boolean not null default false;
alter table if exists public.receipts add column if not exists checked boolean not null default false;
alter table if exists public.subs add column if not exists approval_required boolean not null default false;
alter table if exists public.subs add column if not exists checked boolean not null default true;
alter table if exists public.car_log add column if not exists approval_required boolean not null default false;
alter table if exists public.car_log add column if not exists checked boolean not null default true;

notify pgrst, 'reload schema';
