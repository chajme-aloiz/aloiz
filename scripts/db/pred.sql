-- Jen pro zkoušku v čisté databázi: co v Supabase zakládají služby Auth a Storage
alter table auth.users add column if not exists is_anonymous boolean not null default false;
alter table auth.users add column if not exists email_confirmed_at timestamptz;
alter table storage.buckets add column if not exists public boolean default false, add column if not exists file_size_limit bigint, add column if not exists allowed_mime_types text[];
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(coalesce(current_setting('request.jwt.claim.sub', true), nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'), '')::uuid $$;
