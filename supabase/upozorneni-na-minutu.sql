-- Aloiz: upozornění přesně na minutu (dosud jen každých 5 minut).
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
-- Databáze se každou minutu sama podívá, jestli je co poslat, a Aloize zavolá, jen když ano.

-- Má se právě teď něco poslat? Raději víckrát ano: co přesně a komu, rozhodne Aloiz (lib/notify.ts).
create or replace function public.aloiz_due_now(at timestamptz default now()) returns boolean
language sql stable security definer set search_path = public as $$
  with p as (
    select pr.*, to_char(at at time zone coalesce(nullif(pr.tz, ''), 'Europe/Prague'), 'HH24:MI') as hm
    from public.profiles pr where exists (select 1 from public.push_subs s where s.user_id = pr.id)
  ), clock as (
    select distinct split_part(hm, ':', 1)::int * 60 + split_part(hm, ':', 2)::int as m, coalesce(event_lead, 60) as lead from p
  ), it as (
    select type, due_time, remind,
      case when due_time ~ '^\d{2}:\d{2}' then left(due_time, 2)::int * 60 + substr(due_time, 4, 2)::int else 0 end as start
    from public.items
    where not (type <> 'udalost' and done) and coalesce(remind, '') <> 'off'
      and (coalesce(due_time, '') <> '' or coalesce(remind, '') <> '')
      and (coalesce(repeat_rule, '') <> '' or due_date::text >= to_char(at - interval '2 days', 'YYYY-MM-DD'))
  )
  select
    -- odložená upozornění
    exists (select 1 from public.notify_log where key like 'snooze:%' and sent_at <= at)
    -- ranní, večerní a nedělní souhrn, den před akcí
    or exists (select 1 from p where (morning_on and hm = morning_time) or (evening_on and hm = evening_time)
      or (pending_on and hm = pending_time) or (weekly_on and hm = weekly_time))
    -- připomínky s vlastním časem (minuty před začátkem oddělené čárkou)
    or exists (select 1 from it cross join lateral regexp_split_to_table(it.remind, '\s*,\s*') r
      join clock c on r ~ '^-?\d{1,7}$' and ((it.start - (case when r ~ '^-?\d{1,7}$' then r::int else 0 end)) % 1440 + 1440) % 1440 = c.m)
    -- připomínky podle nastavení rodiče
    or exists (select 1 from it join clock c on coalesce(it.remind, '') = '' and c.lead > 0
      and ((it.start - c.lead) % 1440 + 1440) % 1440 = c.m)
$$;
revoke all on function public.aloiz_due_now(timestamptz) from public, anon, authenticated;

-- Druhý plánovač pro minuty mezi pětiminutovými běhy. Adresu a klíč převezme z toho stávajícího.
do $do$
declare
  cmd text;
begin
  select command into cmd from cron.job where jobname = 'aloiz-upozorneni';
  if cmd is null or cmd not like '%/api/push/cron''%' then
    raise exception 'Plánovač aloiz-upozorneni jsem nenašel nebo vypadá jinak, nic jsem nezměnil. Pošlete tuhle hlášku Aloizovi do vlákna.';
  end if;
  cmd := replace(cmd, '/api/push/cron''', '/api/push/cron?jen=upozorneni''');
  cmd := regexp_replace(cmd, '[;\s]+$', '') || ' where public.aloiz_due_now();';
  perform cron.unschedule(jobid) from cron.job where jobname in ('aloiz-upozorneni-minuta', 'aloiz-uklid-planovace');
  perform cron.schedule('aloiz-upozorneni-minuta', '1-4,6-9,11-14,16-19,21-24,26-29,31-34,36-39,41-44,46-49,51-54,56-59 * * * *', cmd);
  -- Záznamy o bězích plánovače starší než týden mazat, ať nezabírají místo
  perform cron.schedule('aloiz-uklid-planovace', '17 2 * * *', 'delete from cron.job_run_details where end_time < now() - interval ''7 days''');
end $do$;

-- Kontrola: mají tu být tři řádky, všechny active = true
select jobname, schedule, active from cron.job where jobname like 'aloiz-%' order by jobname;
