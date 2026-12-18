-- Historie dotazů v „Zeptej se Aloize“. Spusťte jednou v Supabase SQL Editoru.
-- Obsah je přístupný jen serveru a automaticky se maže po 90 dnech.

create extension if not exists pg_cron with schema pg_catalog;

create table if not exists public.ask_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  thread_id uuid not null,
  question text not null,
  answer text not null,
  created_at timestamptz not null default now()
);
create index if not exists ask_history_user_thread_time on public.ask_history (user_id, thread_id, created_at desc);
create index if not exists ask_history_user_time on public.ask_history (user_id, created_at desc);
alter table public.ask_history enable row level security;
revoke all on public.ask_history from public, anon, authenticated;
grant all on public.ask_history to service_role;

do $$
begin
  if to_regclass('public.ai_usage') is not null then
    update public.ai_usage set label = 'Dotaz' where kind = 'dotaz' and label <> 'Dotaz';
  end if;
end $$;

do $$
begin
  if not exists (select 1 from cron.job where jobname = 'aloiz-ask-history-cleanup') then
    perform cron.schedule(
      'aloiz-ask-history-cleanup',
      '17 * * * *',
      $job$delete from public.ask_history where created_at < now() - interval '90 days'$job$
    );
  end if;
end $$;

notify pgrst, 'reload schema';
