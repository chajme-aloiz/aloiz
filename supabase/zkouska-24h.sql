-- Zkouška bez registrace: data se smažou nejpozději do 24 hodin od založení zkoušky.
-- Spusť jednou v Supabase > SQL Editor (po supabase/zkouska.sql). Dokud to neproběhne,
-- server maže zkušební účty po 1 dni přes starší funkci trial_stale (o pár minut později).

-- Neregistrované (anonymní) účty starší než N minut: server je po jednom smaže i s daty a fotkami.
create or replace function public.trial_stale_minutes(minutes integer, max_rows integer default 25)
returns table (id uuid)
language sql security definer set search_path = '' as $$
  select u.id from auth.users u
  where u.is_anonymous is true and u.created_at < now() - make_interval(mins => minutes)
  order by u.created_at
  limit max_rows;
$$;
revoke all on function public.trial_stale_minutes(integer, integer) from public, anon, authenticated;
grant execute on function public.trial_stale_minutes(integer, integer) to service_role;

notify pgrst, 'reload schema';
