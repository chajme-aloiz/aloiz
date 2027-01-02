-- Aloiz: Návyky (1. 1. 2027, tarif Pohodinda a vyšší).
-- Spusť celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
-- Výpočty (úspěšnost, řada, co se nepočítá) jsou v lib/habits.js.

-- ===== Návyky =====
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade, -- kdo ho založil, tomu se připomíná
  family_id uuid,
  child_id text not null references public.children on delete cascade,               -- čí návyk to je
  name text not null check (char_length(name) between 1 and 60),
  kind text not null default 'done' check (kind in ('done', 'count', 'limit')),       -- splnit | množství | omezit
  target int not null default 1 check (target between 0 and 100000),                 -- množství za den, u omezení nejvýš kolikrát
  unit text not null default '' check (char_length(unit) <= 20),                     -- sklenice, minuty…
  freq text not null default 'day' check (freq in ('day', 'days', 'school', 'week', 'month')),
  days int[] not null default '{}',                                                  -- u 'days': 1 = pondělí … 7 = neděle; u 'week' a 'month' cíl kratšího prvního období
  times int not null default 1 check (times between 1 and 31),                       -- u 'week' a 'month': kolik dní
  start_day date not null default current_date,
  end_day date,
  remind text not null default '' check (remind = '' or remind ~ '^([01]\d|2[0-3]):[0-5]\d$'),
  is_private boolean not null default true,
  reward numeric(12,2) not null default 0 check (reward >= 0),                       -- odměna do Kapesného za splněný týden (měsíc)
  reward_from date,                                                                  -- od kdy se odměny počítají
  paid text[] not null default '{}',                                                 -- začátky období, za která už odměna je
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists habits_family_idx on public.habits (family_id);
create index if not exists habits_kid_idx on public.habits (child_id);
create index if not exists habits_user_idx on public.habits (user_id);
create index if not exists habits_remind_idx on public.habits (remind) where remind <> '';

-- ===== Zápisy po dnech =====
create table if not exists public.habit_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  family_id uuid,
  habit_id uuid not null references public.habits on delete cascade,
  day date not null,
  n int not null default 0 check (n between 0 and 100000),  -- splněno = 1, jinak množství nebo kolikrát
  skip boolean not null default false,                      -- den se nepočítá
  created_at timestamptz not null default now()
);
create unique index if not exists habit_days_day_idx on public.habit_days (habit_id, day);
create index if not exists habit_days_family_idx on public.habit_days (family_id, day);
create index if not exists habit_days_user_idx on public.habit_days (user_id);

-- Vidí a mění jen dospělí s plným přístupem k rodině. Soukromý návyk jen ten, kdo ho založil.
drop trigger if exists set_family on public.habits;
create trigger set_family before insert on public.habits for each row execute function public.set_family();
drop trigger if exists set_family on public.habit_days;
create trigger set_family before insert on public.habit_days for each row execute function public.set_family();

alter table public.habits enable row level security;
drop policy if exists "habits" on public.habits;
create policy "habits" on public.habits for all to authenticated
  using (family_id = public.my_family() and public.my_role() = 'full' and (not is_private or user_id = auth.uid()))
  with check (family_id = public.my_family() and public.my_role() = 'full' and (not is_private or user_id = auth.uid()));

alter table public.habit_days enable row level security;
drop policy if exists "habit_days" on public.habit_days;
-- Poddotaz na habits hlídá stejná pravidla, takže zápisy k cizímu soukromému návyku nejsou vidět
create policy "habit_days" on public.habit_days for all to authenticated
  using (family_id = public.my_family() and public.my_role() = 'full' and exists (select 1 from public.habits h where h.id = habit_id))
  with check (family_id = public.my_family() and public.my_role() = 'full' and exists (select 1 from public.habits h where h.id = habit_id));

revoke all on public.habits, public.habit_days from anon;
grant select, insert, update, delete on public.habits, public.habit_days to authenticated;
grant all on public.habits, public.habit_days to service_role;

-- Když se člen přesune do společné rodiny (přijatá pozvánka), jeho návyky jdou s ním
create or replace function public.move_habits() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.habit_days d set family_id = new.family_id from public.habits h
    where h.id = d.habit_id and h.child_id = new.id and h.family_id is not distinct from old.family_id;
  update public.habits set family_id = new.family_id where child_id = new.id and family_id is not distinct from old.family_id;
  return new;
end $$;
revoke execute on function public.move_habits() from public, anon, authenticated;
drop trigger if exists move_habits on public.children;
create trigger move_habits after update of family_id on public.children
  for each row when (old.family_id is distinct from new.family_id) execute function public.move_habits();

-- ===== Připomínky návyků přesně na minutu =====
-- Stejné jako v upozorneni-na-minutu.sql, navíc poslední podmínka. Když jsi upozorneni-na-minutu.sql pouštěl znovu, pusť po něm i tohle.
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
    -- připomínky návyků
    or exists (select 1 from public.habits h join p on p.id = h.user_id where h.remind = p.hm)
$$;
revoke all on function public.aloiz_due_now(timestamptz) from public, anon, authenticated;

notify pgrst, 'reload schema';

-- Kontrola: mají tu být dva řádky, habit_days a habits
select table_name from information_schema.tables where table_schema = 'public' and table_name in ('habits', 'habit_days') order by table_name;
