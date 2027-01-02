-- Souběžné úpravy, návrat změny od AI a ověření dalších e-mailových adres (2. 1. 2027, nálezy 9–12 z úplné kontroly).
-- Bezpečné spustit opakovaně. Supabase > SQL Editor > New query > vložit > Run.

-- 1) Jak záznam vypadal, než ho změnila AI podle nové zprávy. Platí, dokud změnu někdo nepotvrdí.
alter table public.items add column if not exists prev jsonb;
create or replace function public.forget_prev() returns trigger
language plpgsql set search_path = public as $$
begin
  if coalesce(new.review, '') not like 'change%' then new.prev := null; end if;
  return new;
end $$;
drop trigger if exists forget_prev on public.items;
create trigger forget_prev before update on public.items for each row when (old.prev is not null) execute function public.forget_prev();

-- 2) Uloží jen to, co se v telefonu opravdu změnilo, na aktuální stav. Dva lidé si tak navzájem nic nepřepíšou.
-- changes = [{id, old: {sloupec: hodnota, ze které se vycházelo}, new: {sloupec: nová hodnota}}]
-- Vrací {gone: [smazané mezitím], rows: [uložené záznamy]}. Práva hlídají pravidla tabulky (security invoker).
create or replace function public.save_items(changes jsonb) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare c jsonb; cur public.items; nxt public.items; patch jsonb; k text; gone jsonb := '[]'; done jsonb := '[]';
  cols text[] := array['child_id','type','title','due_date','due_time','end_date','end_time','place','note','done','source','repeat_rule','repeat_until',
    'skip_dates','created_ms','parent_id','source_id','review','remind','handler_id','kind','pay','done_dates','for_parents','for_kids','also_ids','is_private','prev'];
begin
  for c in select x from jsonb_array_elements(changes) x order by x ->> 'id' loop
    select * into cur from public.items where id = c ->> 'id' for update;
    if not found then gone := gone || to_jsonb(c ->> 'id'); continue; end if;
    select coalesce(jsonb_object_agg(e.key, e.value), '{}') into patch from jsonb_each(c -> 'new') e where e.key = any(cols);
    -- Odškrtnuté a vynechané dny opakovaného záznamu se sečtou: každý přidá nebo ubere jen ty svoje
    foreach k in array array['skip_dates', 'done_dates'] loop
      if patch ? k and jsonb_typeof(patch -> k) = 'array' then
        patch := patch || jsonb_build_object(k, (select coalesce(jsonb_agg(distinct d order by d), '[]') from (
          select jsonb_array_elements_text(coalesce(to_jsonb(cur) -> k, '[]')) d
          union select jsonb_array_elements_text(patch -> k)) a
          where not (coalesce(c -> 'old' -> k, '[]') ? a.d and not (patch -> k) ? a.d)));
      end if;
    end loop;
    nxt := jsonb_populate_record(cur, patch);
    update public.items set child_id = nxt.child_id, type = nxt.type, title = nxt.title, due_date = nxt.due_date, due_time = nxt.due_time,
      end_date = nxt.end_date, end_time = nxt.end_time, place = nxt.place, note = nxt.note, done = nxt.done, source = nxt.source,
      repeat_rule = nxt.repeat_rule, repeat_until = nxt.repeat_until, skip_dates = nxt.skip_dates, created_ms = nxt.created_ms, parent_id = nxt.parent_id,
      source_id = case when patch ? 'source_id' and nxt.source_id is not null and not exists (select 1 from public.sources s where s.id = nxt.source_id) then null else nxt.source_id end,
      review = nxt.review, remind = nxt.remind, handler_id = nxt.handler_id, kind = nxt.kind, pay = nxt.pay,
      done_dates = nxt.done_dates, for_parents = nxt.for_parents, for_kids = nxt.for_kids, also_ids = nxt.also_ids, is_private = nxt.is_private, prev = nxt.prev
      where id = cur.id returning * into nxt;
    if not found then gone := gone || to_jsonb(cur.id); else done := done || to_jsonb(nxt); end if;
  end loop;
  return jsonb_build_object('gone', gone, 'rows', done);
end $$;
revoke all on function public.save_items(jsonb) from public, anon;
grant execute on function public.save_items(jsonb) to authenticated;

-- 3) Další adresy pro přeposílání platí, až je majitel schránky potvrdí odkazem z e-mailu.
-- Čekající adresy čte a zapisuje jen server (žádná pravidla = aplikace je nevidí).
do $$ begin
  if to_regclass('public.sender_checks') is null then
    create table public.sender_checks (
      user_id uuid not null references auth.users on delete cascade,
      email text not null,
      token text unique,
      sent_at timestamptz,
      sent_n int not null default 0,
      off boolean not null default false, -- odebraná žádost: řádek drží jen počet odeslaných e-mailů
      created_at timestamptz not null default now(),
      primary key (user_id, email));
    -- Adresy zapsané dřív nikdo neověřil: čekají na potvrzení
    insert into public.sender_checks (user_id, email)
      select p.id, lower(trim(e)) from public.profiles p, unnest(p.sender_emails) e
      where trim(e) <> '' and lower(trim(e)) <> lower(coalesce(p.email, '')) on conflict do nothing;
    update public.profiles set sender_emails = '{}' where cardinality(sender_emails) > 0;
  end if;
end $$;
alter table public.sender_checks enable row level security;
revoke all on public.sender_checks from anon, authenticated;
grant all on public.sender_checks to service_role;

create or replace function public.guard_profile_email() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user not in ('service_role', 'postgres', 'supabase_admin') then
    if new.email is not null and lower(new.email) <> lower(coalesce(auth.jwt() ->> 'email', ''))
       and (tg_op = 'INSERT' or new.email is distinct from old.email) then
      raise exception 'email can only be set by the server';
    end if;
    -- Další adresu přidá jen server po potvrzení, aplikace ji smí leda odebrat
    if exists (select 1 from unnest(coalesce(new.sender_emails, '{}')) e
        where tg_op = 'INSERT' or not e = any(coalesce(old.sender_emails, '{}'))) then
      raise exception 'sender address has to be confirmed';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_profile_email on public.profiles;
create trigger guard_profile_email before insert or update on public.profiles for each row execute function public.guard_profile_email();

notify pgrst, 'reload schema';
