-- Aloiz: databáze. Spusťte celé v Supabase > SQL Editor > New query > Run.

create extension if not exists pgcrypto;

-- Profil rodiče: e-mail, další adresy pro přeposílání, tajný odkaz na kalendář
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  sender_emails text[] not null default '{}',
  feed_token text not null unique default encode(gen_random_bytes(18), 'hex'),
  created_at timestamptz not null default now()
);

create table if not exists public.children (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  cls text not null default '',
  school text not null default '',
  nicks text not null default '',         -- přezdívky a zdrobněliny pro AI, např. "Alži, Bětka"
  color text not null default '#E39A6B',
  created_at timestamptz not null default now()
);

create table if not exists public.items (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  child_id text references public.children on delete cascade,
  type text not null default 'udalost' check (type in ('udalost','ukol','donest')),
  title text not null,
  due_date text not null default '',      -- YYYY-MM-DD nebo prázdné
  due_time text not null default '',      -- HH:MM nebo prázdné
  end_date text not null default '',      -- konec akce YYYY-MM-DD nebo prázdné (= stejný den)
  end_time text not null default '',      -- konec akce HH:MM nebo prázdné
  place text not null default '',
  note text not null default '',
  done boolean not null default false,
  is_private boolean not null default false,
  source text not null default '',
  repeat_rule text not null default '',   -- '' nebo 'weekly'
  repeat_until text not null default '',
  skip_dates text[] not null default '{}',
  created_ms bigint not null default (extract(epoch from now()) * 1000)::bigint
);

-- Návrhy z přeposlaných e-mailů, čekají na kontrolu rodičem
create table if not exists public.inbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  source text not null default '',
  items jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create index if not exists items_user_idx on public.items (user_id);
create index if not exists children_user_idx on public.children (user_id);
create index if not exists inbox_user_idx on public.inbox (user_id);
create index if not exists profiles_email_idx on public.profiles (lower(email));

-- Historie dotazů v „Zeptej se Aloize“ (detailní mazání po 90 dnech nastavuje ask-history.sql).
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

alter table public.profiles enable row level security;
alter table public.children enable row level security;
alter table public.items enable row level security;
alter table public.inbox enable row level security;

-- Každý vidí a mění jen svoje data
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "own children" on public.children;
create policy "own children" on public.children for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own items" on public.items;
create policy "own items" on public.items for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own inbox" on public.inbox;
create policy "own inbox" on public.inbox for select using (user_id = auth.uid());
drop policy if exists "delete own inbox" on public.inbox;
create policy "delete own inbox" on public.inbox for delete using (user_id = auth.uid());

-- Po registraci založit profil automaticky
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, lower(new.email))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Oprávnění pro Data API. Nové projekty Supabase je už nedávají automaticky,
-- bez nich končí čtení i ukládání chybou 403 (permission denied).
-- Které řádky kdo uvidí, dál hlídají pravidla RLS výše.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.profiles, public.children, public.items to authenticated;
grant select, delete on public.inbox to authenticated;
grant all on public.profiles, public.children, public.items, public.inbox, public.ask_history to service_role;

-- ===== Zdroje, úkoly u událostí a ukládání bez kontroly (stejné jako zdroje-a-nastaveni.sql) =====
create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null default '',          -- 'foto', 'pdf', 'text', 'hlas', 'email'
  label text not null default '',         -- např. "Z fotky" nebo "E-mail: Besídka"
  note text not null default '',          -- poznámka rodiče k souborům
  body text not null default '',          -- text zprávy nebo e-mailu
  files jsonb not null default '[]',      -- [{path, type, name}] v úložišti "sources"
  created_at timestamptz not null default now()
);
create index if not exists sources_user_idx on public.sources (user_id);
alter table public.sources enable row level security;
drop policy if exists "own sources" on public.sources;
create policy "own sources" on public.sources for all using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table public.items add column if not exists parent_id text not null default '';
alter table public.items add column if not exists source_id uuid references public.sources on delete set null;
alter table public.items add column if not exists review text not null default '';
alter table public.inbox add column if not exists source_id uuid references public.sources on delete set null;
alter table public.inbox add column if not exists approval boolean not null default false;
alter table public.profiles add column if not exists auto_types text[] not null default '{}';
alter table public.profiles add column if not exists approval_types text[] not null default '{}';

grant select, insert, update, delete on public.sources to authenticated;
grant all on public.sources to service_role;

-- Úložiště pro fotky a PDF. Soubory leží ve složce s id uživatele, nikdo jiný k nim nemá přístup.
insert into storage.buckets (id, name, public, file_size_limit)
values ('sources', 'sources', false, 10485760)
on conflict (id) do nothing;

drop policy if exists "aloiz own files read" on storage.objects;
create policy "aloiz own files read" on storage.objects for select to authenticated
  using (bucket_id = 'sources' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "aloiz own files add" on storage.objects;
create policy "aloiz own files add" on storage.objects for insert to authenticated
  with check (bucket_id = 'sources' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "aloiz own files delete" on storage.objects;
create policy "aloiz own files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'sources' and (storage.foldername(name))[1] = auth.uid()::text);

-- Ať Data API hned ví o nových sloupcích
notify pgrst, 'reload schema';

-- ===== Ranní souhrn a upozornění (stejné jako upozorneni.sql) =====
-- Nastavení upozornění u každého rodiče
alter table public.profiles add column if not exists morning_on boolean not null default true;
alter table public.profiles add column if not exists morning_time text not null default '07:00';
alter table public.profiles add column if not exists evening_on boolean not null default false;
alter table public.profiles add column if not exists evening_time text not null default '19:00';
alter table public.profiles add column if not exists event_lead integer not null default 60;  -- minut před akcí s časem, 0 = nepřipomínat
alter table public.profiles add column if not exists tz text not null default 'Europe/Prague';
-- Hlídání nevyřízených úkolů den před akcí a nedělní přehled týdne
alter table public.profiles add column if not exists pending_on boolean not null default true;
alter table public.profiles add column if not exists pending_time text not null default '18:00';
alter table public.profiles add column if not exists weekly_on boolean not null default true;
alter table public.profiles add column if not exists weekly_time text not null default '18:00';
-- Jazyk aplikace (cs, en, sk, pl, de, es, fr, zh, hi); prázdné = zatím nevybráno
alter table public.profiles add column if not exists lang text not null default '';
-- Okres školy kvůli jarním prázdninám (prazdniny.sql): "none" = bez jarních, "off" = prázdniny neukazovat
alter table public.profiles add column if not exists district text not null default '';
-- Okres školy u každého dítěte (prazdniny-deti.sql), prázdné = podle profiles.district
alter table public.children add column if not exists district text not null default '';

-- Upozornění u jedné položky: '' = podle nastavení, 'off' = žádné, číslo = minut před začátkem
-- (u celodenních se počítá od půlnoci, záporné číslo = až v ten den, např. -420 = v 7:00)
alter table public.items add column if not exists remind text not null default '';
alter table public.items add column if not exists remind_user_id uuid references auth.users on delete set null;
update public.items set remind_user_id = user_id
  where remind_user_id is null and remind not in ('', 'off');

create or replace function public.set_item_remind_owner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if coalesce(new.remind, '') not in ('', 'off') then
      new.remind_user_id := coalesce(auth.uid(), new.user_id);
    else
      new.remind_user_id := null;
    end if;
  elsif new.remind is distinct from old.remind then
    if coalesce(new.remind, '') not in ('', 'off') then
      new.remind_user_id := coalesce(auth.uid(), new.user_id);
    else
      new.remind_user_id := null;
    end if;
  elsif auth.uid() is not null then
    new.remind_user_id := old.remind_user_id;
  end if;
  return new;
end $$;

drop trigger if exists items_remind_owner_insert on public.items;
create trigger items_remind_owner_insert before insert on public.items
  for each row execute function public.set_item_remind_owner();
drop trigger if exists items_remind_owner_update on public.items;
create trigger items_remind_owner_update before update of remind, remind_user_id on public.items
  for each row execute function public.set_item_remind_owner();

-- Zařízení, na která se posílají upozornění (telefon, počítač)
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  p256dh text not null,
  auth text not null,
  device text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists push_subs_user_idx on public.push_subs (user_id);
alter table public.push_subs enable row level security;
drop policy if exists "own push" on public.push_subs;
create policy "own push" on public.push_subs for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Co už bylo odesláno, aby nic nepřišlo dvakrát
create table if not exists public.notify_log (
  user_id uuid not null references auth.users on delete cascade,
  key text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.notify_log enable row level security;

grant select, insert, update, delete on public.push_subs to authenticated;
grant all on public.push_subs, public.notify_log to service_role;

-- WhatsApp
-- Propojené číslo (jen číslice, např. 420777123456) a jednorázový kód pro propojení
alter table public.profiles add column if not exists wa_phone text;
alter table public.profiles add column if not exists wa_code text;
alter table public.profiles add column if not exists wa_code_at timestamptz;
create unique index if not exists profiles_wa_phone_idx on public.profiles (wa_phone) where wa_phone is not null;
create index if not exists profiles_wa_code_idx on public.profiles (wa_code) where wa_code is not null;

-- Číslo smí zapsat jen server po ověření kódem z WhatsAppu. Aplikace ho umí jen odpojit (smazat).
create or replace function public.guard_wa_phone() returns trigger language plpgsql as $$
begin
  if current_user not in ('service_role', 'postgres', 'supabase_admin') and new.wa_phone is not null
     and (tg_op = 'INSERT' or new.wa_phone is distinct from old.wa_phone) then
    raise exception 'wa_phone can only be set by the server';
  end if;
  return new;
end $$;
drop trigger if exists guard_wa_phone on public.profiles;
create trigger guard_wa_phone before insert or update on public.profiles
  for each row execute function public.guard_wa_phone();

-- Už zpracované zprávy, aby se nic neuložilo dvakrát, když WhatsApp zprávu pošle znovu
create table if not exists public.wa_seen (
  id text primary key,
  at timestamptz not null default now()
);
alter table public.wa_seen enable row level security;
grant all on public.wa_seen to service_role;

-- Zprávy, které rodič pošle těsně po sobě (přeposlaná zpráva + vlastní text k ní), se čtou spolu.
-- Tady krátce počkají (pár sekund), než je poslední z nich vyzvedne.
create table if not exists public.wa_pending (
  id text primary key,
  phone text not null,
  msg jsonb not null,
  at timestamptz not null default now()
);
create index if not exists wa_pending_phone_idx on public.wa_pending (phone, at);
alter table public.wa_pending enable row level security;
grant all on public.wa_pending to service_role;

notify pgrst, 'reload schema';

-- ===== Společná rodina pro víc účtů (stejné jako rodina.sql) =====

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create table if not exists public.family_members (
  user_id uuid primary key references auth.users on delete cascade,
  family_id uuid not null references public.families on delete cascade,
  self_child_id text,                       -- který člen rodiny je tento účet („Já“)
  display_name text not null default '',    -- jméno do pozvánky a upozornění, např. „Jakub“
  joined_at timestamptz not null default now()
);
create index if not exists family_members_family_idx on public.family_members (family_id);

-- Rodina přihlášeného uživatele (pro pravidla RLS)
create or replace function public.my_family() returns uuid
language sql stable security definer set search_path = public as $$
  select family_id from public.family_members where user_id = auth.uid()
$$;

-- Rodina daného účtu; když ještě žádnou nemá, založí ji
create or replace function public.ensure_family(u uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare f uuid;
begin
  if u is null then return null; end if;
  select family_id into f from public.family_members where user_id = u;
  if f is null then
    insert into public.families default values returning id into f;
    insert into public.family_members (user_id, family_id) values (u, f) on conflict (user_id) do nothing;
    select family_id into f from public.family_members where user_id = u;
  end if;
  return f;
end $$;

-- Je účet (podle id v textu, např. složka v úložišti) ve stejné rodině jako přihlášený?
create or replace function public.in_my_family(u text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.family_members m
    where m.user_id::text = u and m.family_id = (select family_id from public.family_members where user_id = auth.uid()))
$$;

revoke execute on function public.ensure_family(uuid) from public, anon, authenticated;

-- Každý stávající účet dostane svou rodinu
do $$ begin perform public.ensure_family(id) from auth.users; end $$;

-- Data patří rodině
alter table public.children add column if not exists family_id uuid references public.families on delete cascade;
alter table public.items add column if not exists family_id uuid references public.families on delete cascade;
alter table public.sources add column if not exists family_id uuid references public.families on delete cascade;

update public.children c set family_id = m.family_id from public.family_members m where c.family_id is null and m.user_id = c.user_id;
update public.items i set family_id = m.family_id from public.family_members m where i.family_id is null and m.user_id = i.user_id;
update public.sources s set family_id = m.family_id from public.family_members m where s.family_id is null and m.user_id = s.user_id;

create index if not exists children_family_idx on public.children (family_id);
create index if not exists items_family_idx on public.items (family_id);
create index if not exists sources_family_idx on public.sources (family_id);

-- Nový záznam se sám zařadí do rodiny toho, kdo ho přidal (i ze serveru: e-mail, WhatsApp)
create or replace function public.set_family() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.family_id is null then new.family_id := public.ensure_family(coalesce(new.user_id, auth.uid())); end if;
  return new;
end $$;
drop trigger if exists set_family on public.children;
create trigger set_family before insert on public.children for each row execute function public.set_family();
drop trigger if exists set_family on public.items;
create trigger set_family before insert on public.items for each row execute function public.set_family();
drop trigger if exists set_family on public.sources;
create trigger set_family before insert on public.sources for each row execute function public.set_family();

-- Kdo je v rodině, vidí a mění všechno rodinné
drop policy if exists "own children" on public.children;
drop policy if exists "family children" on public.children;
create policy "family children" on public.children for all
  using (family_id = public.my_family()) with check (family_id = public.my_family());
drop policy if exists "own items" on public.items;
drop policy if exists "family items" on public.items;
create policy "family items" on public.items for all
  using (family_id = public.my_family()) with check (family_id = public.my_family());
drop policy if exists "own sources" on public.sources;
drop policy if exists "family sources" on public.sources;
create policy "family sources" on public.sources for all
  using (family_id = public.my_family()) with check (family_id = public.my_family());

-- Členové rodiny vidí jeden druhého; každý smí změnit jen své jméno a to, který člen je „Já“
alter table public.family_members enable row level security;
alter table public.families enable row level security;
drop policy if exists "family members read" on public.family_members;
create policy "family members read" on public.family_members for select using (family_id = public.my_family());
drop policy if exists "own membership update" on public.family_members;
create policy "own membership update" on public.family_members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.family_members from authenticated, anon;
grant select on public.family_members to authenticated;
grant update (self_child_id, display_name) on public.family_members to authenticated;
grant all on public.families, public.family_members to service_role;

-- Vlastní pojmenování členů rodiny (každý účet své, např. „Bětka“ místo „Alžběta“)
create table if not exists public.member_names (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  child_id text not null references public.children on delete cascade,
  name text not null default '',
  primary key (user_id, child_id)
);
alter table public.member_names enable row level security;
drop policy if exists "own member names" on public.member_names;
create policy "own member names" on public.member_names for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.member_names to authenticated;
grant all on public.member_names to service_role;

-- Pozvánky do rodiny: odkaz platí 7 dní a jde použít jen jednou
create table if not exists public.family_invites (
  token text primary key default encode(gen_random_bytes(16), 'hex'),
  family_id uuid not null references public.families on delete cascade,
  created_by uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references auth.users on delete set null,
  used_at timestamptz
);
alter table public.family_invites enable row level security;
grant all on public.family_invites to service_role;

create or replace function public.create_invite() returns text
language plpgsql security definer set search_path = public as $$
declare tok text;
begin
  if auth.uid() is null then raise exception 'login'; end if;
  insert into public.family_invites (family_id, created_by) values (public.ensure_family(auth.uid()), auth.uid()) returning token into tok;
  return tok;
end $$;

-- Kdo zve a jestli pozvánka ještě platí (pro obrazovku „Připojit se k rodině“)
create or replace function public.invite_info(tok text)
returns table (inviter text, valid boolean, already boolean)
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(m.display_name, ''), ''),
         i.used_by is null and i.expires_at > now(),
         i.family_id = (select family_id from public.family_members where user_id = auth.uid())
  from public.family_invites i
  left join public.family_members m on m.user_id = i.created_by
  where i.token = tok
$$;

-- Připojit se k rodině. Když byl účet ve své rodině sám, jeho záznamy se přenesou do nové.
create or replace function public.join_family(tok text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv public.family_invites; me uuid := auth.uid(); old uuid; others int;
begin
  if me is null then raise exception 'login'; end if;
  select * into inv from public.family_invites where token = tok for update;
  if not found or inv.used_by is not null or inv.expires_at < now() then raise exception 'invite_invalid'; end if;
  old := public.ensure_family(me);
  if old = inv.family_id then return old; end if;
  select count(*) into others from public.family_members where family_id = old and user_id <> me;
  if others = 0 then
    update public.children set family_id = inv.family_id where family_id = old;
    update public.items set family_id = inv.family_id where family_id = old;
    update public.sources set family_id = inv.family_id where family_id = old;
  end if;
  update public.family_members set family_id = inv.family_id, joined_at = now() where user_id = me;
  update public.family_invites set used_by = me, used_at = now() where token = tok;
  if others = 0 then delete from public.families where id = old; end if;
  return inv.family_id;
end $$;

-- Odejít z rodiny: účet dostane novou prázdnou rodinu, společné záznamy zůstanou ostatním
create or replace function public.leave_family() returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); old uuid; f uuid; others int;
begin
  if me is null then raise exception 'login'; end if;
  old := public.ensure_family(me);
  select count(*) into others from public.family_members where family_id = old and user_id <> me;
  if others = 0 then return old; end if;
  insert into public.families default values returning id into f;
  update public.family_members set family_id = f, self_child_id = null, joined_at = now() where user_id = me;
  delete from public.member_names where user_id = me;
  return f;
end $$;

-- Spojit dva stejné členy rodiny (např. oba rodiče zapsali stejné dítě): položky přejdou na jednoho
create or replace function public.merge_members(keep text, drop_id text) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family();
begin
  if f is null or keep = drop_id then raise exception 'not_allowed'; end if;
  if (select count(*) from public.children where id in (keep, drop_id) and family_id = f) <> 2 then raise exception 'not_allowed'; end if;
  update public.items set child_id = keep where child_id = drop_id and family_id = f;
  update public.family_members set self_child_id = keep where self_child_id = drop_id and family_id = f;
  delete from public.member_names where child_id = drop_id;
  delete from public.children where id = drop_id and family_id = f;
end $$;

grant execute on function public.create_invite(), public.invite_info(text), public.join_family(text),
  public.leave_family(), public.merge_members(text, text) to authenticated;

-- Novému účtu hned založit profil i rodinu
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, lower(new.email))
  on conflict (id) do nothing;
  perform public.ensure_family(new.id);
  return new;
end $$;

-- Fotky a PDF ve zdrojích: vidí je celá rodina
drop policy if exists "aloiz own files read" on storage.objects;
drop policy if exists "aloiz family files read" on storage.objects;
create policy "aloiz family files read" on storage.objects for select to authenticated
  using (bucket_id = 'sources' and public.in_my_family((storage.foldername(name))[1]));
drop policy if exists "aloiz own files delete" on storage.objects;
drop policy if exists "aloiz family files delete" on storage.objects;
create policy "aloiz family files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'sources' and public.in_my_family((storage.foldername(name))[1]));

-- Školní systémy (Bakaláři), viz skola.sql
-- Propojené školní účty. Čte a zapisuje je jen server (žádná pravidla pro aplikaci),
-- takže zašifrovaný přístupový klíč se do prohlížeče nikdy nedostane. Heslo se neukládá vůbec.
create table if not exists public.school_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  child_id text references public.children on delete set null,
  system text not null default 'bakalari',
  school_name text not null default '',
  school_url text not null,
  username text not null,
  student_name text not null default '',
  token_enc text,                         -- zašifrovaný obnovovací klíč (AES-256-GCM, klíč jen ve Vercelu)
  status text not null default 'ok',      -- ok | relogin (je potřeba znovu zadat heslo)
  last_sync timestamptz,
  last_error text,
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, system, school_url, username)
);
create index if not exists school_links_due_idx on public.school_links (last_sync) where status = 'ok';
alter table public.school_links enable row level security;
revoke all on public.school_links from anon, authenticated;
grant all on public.school_links to service_role;

-- Co už Aloiz ze školního systému přečetl, aby se nic nečetlo dvakrát
create table if not exists public.school_seen (
  link_id uuid not null references public.school_links on delete cascade,
  key text not null,
  at timestamptz not null default now(),
  primary key (link_id, key)
);
alter table public.school_seen enable row level security;
revoke all on public.school_seen from anon, authenticated;
grant all on public.school_seen to service_role;

notify pgrst, 'reload schema';

-- ===== Zpětná vazba (stejné jako zpetna-vazba.sql) =====
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade,  -- se zrušením účtu zmizí i jeho zprávy
  email text not null default '',          -- e-mail rodiče, aby šlo odpovědět
  kind text not null default 'bug' check (kind in ('bug','idea','other')),
  message text not null,
  lang text not null default '',
  device text not null default '',         -- prohlížeč a zařízení (pomáhá najít chybu)
  done boolean not null default false,     -- zaškrtněte, až to vyřešíte
  created_at timestamptz not null default now()
);
create index if not exists feedback_created_idx on public.feedback (created_at desc);
alter table public.feedback enable row level security;
grant all on public.feedback to service_role;
-- ===== Spolupráce v rodině: kdo co vyřeší, přístup jen ke čtení, sdílení akce (stejné jako spoluprace.sql) =====

-- ===== 1) Kdo to vyřeší =====
alter table public.items add column if not exists handler_id text not null default '';  -- člen rodiny, '' = zatím nikdo

-- ===== 2) Přístup v rodině =====
-- role: 'full' = vidí a mění všechno, 'read' = jen se dívá (chůva, babička)
-- kids: koho z rodiny vidí ten, kdo má jen čtení; prázdné = všechny
alter table public.family_members add column if not exists role text not null default 'full';
alter table public.family_members add column if not exists kids text[] not null default '{}';
alter table public.family_invites add column if not exists role text not null default 'full';
alter table public.family_invites add column if not exists kids text[] not null default '{}';

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.family_members where user_id = auth.uid()), 'full')
$$;

-- Vidí přihlášený položky tohoto člena rodiny?
create or replace function public.can_see_member(cid text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select m.role = 'full' or cardinality(m.kids) = 0
      or (cid is not null and (cid = any(m.kids) or coalesce(cid = m.self_child_id, false)))
    from public.family_members m where m.user_id = auth.uid()), true)
$$;

-- Vidí přihlášený tohoto člena v seznamu? (dospělé s účtem vidí vždy, ať je jasné, kdo co vyřeší)
create or replace function public.can_see_person(cid text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_see_member(cid) or exists (select 1 from public.family_members m
    where m.self_child_id = cid and m.family_id = public.my_family())
$$;

-- Vidí přihlášený celou rodinu (i zdroje a soubory)?
create or replace function public.sees_all() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select m.role = 'full' or cardinality(m.kids) = 0
    from public.family_members m where m.user_id = auth.uid()), true)
$$;

-- Pravidla: číst podle přístupu, měnit jen s plným přístupem
drop policy if exists "family children" on public.children;
drop policy if exists "family children read" on public.children;
drop policy if exists "family children add" on public.children;
drop policy if exists "family children change" on public.children;
drop policy if exists "family children delete" on public.children;
create policy "family children read" on public.children for select
  using (family_id = public.my_family() and public.can_see_person(id));
create policy "family children add" on public.children for insert
  with check (family_id = public.my_family() and public.my_role() = 'full');
create policy "family children change" on public.children for update
  using (family_id = public.my_family() and public.my_role() = 'full')
  with check (family_id = public.my_family() and public.my_role() = 'full');
create policy "family children delete" on public.children for delete
  using (family_id = public.my_family() and public.my_role() = 'full');

drop policy if exists "family items" on public.items;
drop policy if exists "family items read" on public.items;
drop policy if exists "family items add" on public.items;
drop policy if exists "family items change" on public.items;
drop policy if exists "family items delete" on public.items;
create policy "family items read" on public.items for select
  using (family_id = public.my_family() and public.can_see_member(child_id));
create policy "family items add" on public.items for insert
  with check (family_id = public.my_family() and public.my_role() = 'full');
create policy "family items change" on public.items for update
  using (family_id = public.my_family() and public.my_role() = 'full')
  with check (family_id = public.my_family() and public.my_role() = 'full');
create policy "family items delete" on public.items for delete
  using (family_id = public.my_family() and public.my_role() = 'full');

drop policy if exists "family sources" on public.sources;
drop policy if exists "family sources read" on public.sources;
drop policy if exists "family sources add" on public.sources;
drop policy if exists "family sources change" on public.sources;
drop policy if exists "family sources delete" on public.sources;
create policy "family sources read" on public.sources for select
  using (family_id = public.my_family() and public.sees_all());
create policy "family sources add" on public.sources for insert
  with check (family_id = public.my_family() and public.my_role() = 'full');
create policy "family sources change" on public.sources for update
  using (family_id = public.my_family() and public.my_role() = 'full')
  with check (family_id = public.my_family() and public.my_role() = 'full');
create policy "family sources delete" on public.sources for delete
  using (family_id = public.my_family() and public.my_role() = 'full');

-- Soubory ve zdrojích: číst jen s přístupem k celé rodině, mazat jen s plným přístupem
drop policy if exists "aloiz family files read" on storage.objects;
create policy "aloiz family files read" on storage.objects for select to authenticated
  using (bucket_id = 'sources' and public.in_my_family((storage.foldername(name))[1]) and public.sees_all());
drop policy if exists "aloiz family files delete" on storage.objects;
create policy "aloiz family files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'sources' and public.in_my_family((storage.foldername(name))[1]) and public.my_role() = 'full');

-- Vzít si úkol na starost (nebo ho pustit). Smí i ten, kdo má jen čtení, např. babička „vyzvednu Emu“.
create or replace function public.take_item(item text, take boolean) returns text
language plpgsql security definer set search_path = public as $$
declare me_child text; f uuid := public.my_family(); cur text; nxt text;
begin
  select self_child_id into me_child from public.family_members where user_id = auth.uid();
  if f is null or coalesce(me_child, '') = '' then raise exception 'no_self'; end if;
  select handler_id into cur from public.items where id = item and family_id = f and public.can_see_member(child_id);
  if not found then raise exception 'not_allowed'; end if;
  nxt := case when take then me_child when cur = me_child then '' else cur end;
  update public.items set handler_id = nxt where id = item;
  return nxt;
end $$;

-- Pozvánka s druhem přístupu (stará verze bez parametrů se nahradí)
drop function if exists public.create_invite();
create or replace function public.create_invite(r text default 'full', k text[] default '{}') returns text
language plpgsql security definer set search_path = public as $$
declare tok text;
begin
  if auth.uid() is null then raise exception 'login'; end if;
  if public.my_role() <> 'full' or r not in ('full', 'read') then raise exception 'not_allowed'; end if;
  insert into public.family_invites (family_id, created_by, role, kids)
    values (public.ensure_family(auth.uid()), auth.uid(), r, case when r = 'read' then coalesce(k, '{}') else '{}' end)
    returning token into tok;
  return tok;
end $$;

drop function if exists public.invite_info(text);
create or replace function public.invite_info(tok text)
returns table (inviter text, valid boolean, already boolean, role text)
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(m.display_name, ''), ''),
         i.used_by is null and i.expires_at > now(),
         i.family_id = (select family_id from public.family_members where user_id = auth.uid()),
         i.role
  from public.family_invites i
  left join public.family_members m on m.user_id = i.created_by
  where i.token = tok
$$;

create or replace function public.join_family(tok text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv public.family_invites; me uuid := auth.uid(); old uuid; others int;
begin
  if me is null then raise exception 'login'; end if;
  select * into inv from public.family_invites where token = tok for update;
  if not found or inv.used_by is not null or inv.expires_at < now() then raise exception 'invite_invalid'; end if;
  old := public.ensure_family(me);
  if old = inv.family_id then return old; end if;
  select count(*) into others from public.family_members where family_id = old and user_id <> me;
  if others = 0 then
    update public.children set family_id = inv.family_id where family_id = old;
    update public.items set family_id = inv.family_id where family_id = old;
    update public.sources set family_id = inv.family_id where family_id = old;
  end if;
  update public.family_members set family_id = inv.family_id, role = inv.role, kids = inv.kids, joined_at = now() where user_id = me;
  update public.family_invites set used_by = me, used_at = now() where token = tok;
  if others = 0 then delete from public.families where id = old; end if;
  return inv.family_id;
end $$;

create or replace function public.leave_family() returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); old uuid; f uuid; others int;
begin
  if me is null then raise exception 'login'; end if;
  old := public.ensure_family(me);
  select count(*) into others from public.family_members where family_id = old and user_id <> me;
  if others = 0 then return old; end if;
  insert into public.families default values returning id into f;
  update public.family_members set family_id = f, self_child_id = null, role = 'full', kids = '{}', joined_at = now() where user_id = me;
  delete from public.member_names where user_id = me;
  return f;
end $$;

-- Změnit přístup jiného dospělého v rodině (jen s plným přístupem)
create or replace function public.set_member_access(u uuid, r text, k text[]) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family();
begin
  if public.my_role() <> 'full' or u = auth.uid() or r not in ('full', 'read') then raise exception 'not_allowed'; end if;
  update public.family_members set role = r, kids = case when r = 'read' then coalesce(k, '{}') else '{}' end
    where user_id = u and family_id = f;
  if not found then raise exception 'not_allowed'; end if;
end $$;

-- Odebrat dospělého z rodiny: dostane novou prázdnou rodinu, společné záznamy zůstanou
create or replace function public.remove_member(u uuid) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family(); nf uuid;
begin
  if public.my_role() <> 'full' or u = auth.uid() then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.family_members where user_id = u and family_id = f) then raise exception 'not_allowed'; end if;
  insert into public.families default values returning id into nf;
  update public.family_members set family_id = nf, self_child_id = null, role = 'full', kids = '{}', joined_at = now() where user_id = u;
  delete from public.member_names where user_id = u;
end $$;

-- ===== 3) Sdílení jedné akce odkazem =====
create table if not exists public.item_shares (
  token text primary key default encode(gen_random_bytes(12), 'hex'),
  item_id text not null unique references public.items on delete cascade,
  family_id uuid references public.families on delete cascade,
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.item_shares enable row level security;
drop policy if exists "family shares read" on public.item_shares;
create policy "family shares read" on public.item_shares for select using (
  family_id = public.my_family() and public.my_role() = 'full'
  and exists (select 1 from public.items i where i.id = item_shares.item_id and not i.is_private)
);
revoke all on public.item_shares from authenticated, anon;
grant select on public.item_shares to authenticated;
grant all on public.item_shares to service_role;

create or replace function public.share_item(item text) returns text
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family(); tok text;
begin
  if f is null or public.my_role() <> 'full' then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.items where id = item and family_id = f and not is_private) then raise exception 'not_allowed'; end if;
  insert into public.item_shares (item_id, family_id, created_by) values (item, f, auth.uid()) on conflict (item_id) do nothing;
  select token into tok from public.item_shares where item_id = item;
  return tok;
end $$;

create or replace function public.unshare_item(item text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.my_role() <> 'full' then raise exception 'not_allowed'; end if;
  delete from public.item_shares where item_id = item and family_id = public.my_family();
end $$;

grant execute on function public.my_role(), public.can_see_member(text), public.can_see_person(text), public.sees_all(),
  public.take_item(text, boolean), public.create_invite(text, text[]), public.invite_info(text), public.join_family(text),
  public.leave_family(), public.set_member_access(uuid, text, text[]), public.remove_member(uuid),
  public.share_item(text), public.unshare_item(text) to authenticated;

-- ===== Platby, podpisy a odškrtávání opakovaných úkolů (stejné jako platby-podpisy.sql) =====
-- Druh úkolu: '' obecný, 'pay' platba, 'sign' podepsat a vrátit
alter table public.items add column if not exists kind text not null default '';
-- Platba: {amount, currency, account, vs, msg}
alter table public.items add column if not exists pay jsonb not null default '{}';
-- Opakovaný úkol (např. plavky každé úterý): termíny, které jsou už hotové / sbalené
alter table public.items add column if not exists done_dates text[] not null default '{}';

-- ===== Střídavá péče: společné děti s druhou domácností (stejné jako stridava-pece.sql) =====
-- Které dítě je společné s kterou další rodinou (domovská rodina dítěte je children.family_id)
create table if not exists public.child_shares (
  child_id text not null references public.children on delete cascade,
  family_id uuid not null references public.families on delete cascade,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  primary key (child_id, family_id)
);
create index if not exists child_shares_family_idx on public.child_shares (family_id);
alter table public.child_shares enable row level security;
revoke all on public.child_shares from anon, authenticated;
grant all on public.child_shares to service_role;

-- Je to společné dítě mé rodiny s jinou domácností (ať už je u nás doma, nebo nám ho nasdíleli)?
create or replace function public.my_kid(cid text) returns boolean
language sql stable security definer set search_path = public as $$
  select cid is not null and exists (select 1 from public.child_shares s join public.children c on c.id = s.child_id
    where s.child_id = cid and (s.family_id = public.my_family() or c.family_id = public.my_family()))
$$;

-- Pravidla: společné dítě a jeho položky vidí a mění obě domácnosti
drop policy if exists "family children read" on public.children;
create policy "family children read" on public.children for select
  using ((family_id = public.my_family() and public.can_see_person(id)) or (public.my_kid(id) and public.can_see_member(id)));
drop policy if exists "family children change" on public.children;
create policy "family children change" on public.children for update
  using ((family_id = public.my_family() or public.my_kid(id)) and public.my_role() = 'full')
  with check ((family_id = public.my_family() or public.my_kid(id)) and public.my_role() = 'full');
-- Smazat dítě smí jen jeho domovská rodina (druhá domácnost ho jen přestane sdílet)

drop policy if exists "family items read" on public.items;
create policy "family items read" on public.items for select
  using ((family_id = public.my_family() or public.my_kid(child_id)) and public.can_see_member(child_id));
drop policy if exists "family items change" on public.items;
create policy "family items change" on public.items for update
  using ((family_id = public.my_family() or public.my_kid(child_id)) and public.my_role() = 'full')
  with check ((family_id = public.my_family() or public.my_kid(child_id)) and public.my_role() = 'full');
drop policy if exists "family items delete" on public.items;
create policy "family items delete" on public.items for delete
  using ((family_id = public.my_family() or public.my_kid(child_id)) and public.my_role() = 'full');

-- Zdroj (fotka lístku, e-mail) u položky společného dítěte vidí i druhá domácnost
drop policy if exists "shared kid sources read" on public.sources;
create policy "shared kid sources read" on public.sources for select
  using (public.sees_all() and exists (select 1 from public.items i where i.source_id = sources.id and public.my_kid(i.child_id)));
drop policy if exists "aloiz shared kid files read" on storage.objects;
create policy "aloiz shared kid files read" on storage.objects for select to authenticated
  using (bucket_id = 'sources' and public.sees_all() and exists (select 1 from public.items i
    where i.source_id::text = (storage.foldername(name))[2] and public.my_kid(i.child_id)));

-- Společné děti a s kým: u domovské rodiny jména dospělých z druhé domácnosti a naopak
create or replace function public.coparent_kids()
returns table (child_id text, family_id uuid, home boolean, names text)
language sql stable security definer set search_path = public as $$
  select s.child_id, s.family_id, true,
         coalesce((select string_agg(nullif(m.display_name, ''), ', ') from public.family_members m where m.family_id = s.family_id and m.role = 'full'), '')
    from public.child_shares s join public.children c on c.id = s.child_id
    where c.family_id = public.my_family()
  union all
  select s.child_id, s.family_id, false,
         coalesce((select string_agg(nullif(m.display_name, ''), ', ') from public.family_members m where m.family_id = c.family_id and m.role = 'full'), '')
    from public.child_shares s join public.children c on c.id = s.child_id
    where s.family_id = public.my_family()
$$;

-- Pozvánka: 'full' partner, 'read' chůva/babička, 'coparent' druhý rodič z jiné domácnosti (jen vybrané děti)
create or replace function public.create_invite(r text default 'full', k text[] default '{}') returns text
language plpgsql security definer set search_path = public as $$
declare tok text; f uuid;
begin
  if auth.uid() is null then raise exception 'login'; end if;
  if public.my_role() <> 'full' or r not in ('full', 'read', 'coparent') then raise exception 'not_allowed'; end if;
  f := public.ensure_family(auth.uid());
  if r = 'coparent' then
    -- jen děti, které jsou doma v mé rodině, a ne dospělí s účtem
    if coalesce(cardinality(k), 0) = 0 or exists (select 1 from unnest(k) x
        where not exists (select 1 from public.children c where c.id = x and c.family_id = f)
           or exists (select 1 from public.family_members m where m.self_child_id = x)) then
      raise exception 'not_allowed';
    end if;
  end if;
  insert into public.family_invites (family_id, created_by, role, kids)
    values (f, auth.uid(), r, case when r in ('read', 'coparent') then coalesce(k, '{}') else '{}' end)
    returning token into tok;
  return tok;
end $$;

drop function if exists public.invite_info(text);
create or replace function public.invite_info(tok text)
returns table (inviter text, valid boolean, already boolean, role text, kid_names text)
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(m.display_name, ''), ''),
         i.used_by is null and i.expires_at > now(),
         i.family_id = (select family_id from public.family_members where user_id = auth.uid()),
         i.role,
         case when i.role = 'coparent' then coalesce((select string_agg(c.name, ', ') from public.children c
           where c.id = any(i.kids) and c.family_id = i.family_id), '') else '' end
  from public.family_invites i
  left join public.family_members m on m.user_id = i.created_by
  where i.token = tok
$$;

-- Připojit se. Druhý rodič zůstává ve své rodině, jen k ní přibudou společné děti.
create or replace function public.join_family(tok text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv public.family_invites; me uuid := auth.uid(); old uuid; others int;
begin
  if me is null then raise exception 'login'; end if;
  select * into inv from public.family_invites where token = tok for update;
  if not found or inv.used_by is not null or inv.expires_at < now() then raise exception 'invite_invalid'; end if;
  old := public.ensure_family(me);
  if inv.role = 'coparent' then
    if old = inv.family_id or public.my_role() <> 'full' then raise exception 'not_allowed'; end if;
    insert into public.child_shares (child_id, family_id, created_by)
      select c.id, old, inv.created_by from public.children c where c.id = any(inv.kids) and c.family_id = inv.family_id
      on conflict do nothing;
    update public.family_invites set used_by = me, used_at = now() where token = tok;
    return old;
  end if;
  if old = inv.family_id then return old; end if;
  select count(*) into others from public.family_members where family_id = old and user_id <> me;
  if others = 0 then
    update public.children set family_id = inv.family_id where family_id = old;
    update public.items set family_id = inv.family_id where family_id = old;
    update public.sources set family_id = inv.family_id where family_id = old;
  end if;
  update public.family_members set family_id = inv.family_id, role = inv.role, kids = inv.kids, joined_at = now() where user_id = me;
  update public.family_invites set used_by = me, used_at = now() where token = tok;
  if others = 0 then delete from public.families where id = old; end if;
  return inv.family_id;
end $$;

-- Přestat sdílet dítě s jednou domácností. Obě domácnosti si nechají všechno, co je u dítěte
-- zapsané, ať to zapsal kdokoli: druhá domácnost dostane vlastní kopii dítěte se všemi jeho
-- událostmi a úkoly a domovská rodina kopie toho, co zapsala druhá domácnost.
create or replace function public.release_child(cid text, fam uuid) returns void
language plpgsql security definer set search_path = public as $$
declare nid text; owner uuid; home uuid; howner uuid;
begin
  if not exists (select 1 from public.child_shares where child_id = cid and family_id = fam) then return; end if;
  select family_id, user_id into home, howner from public.children where id = cid;
  select coalesce((select user_id from public.family_members where family_id = home order by joined_at limit 1), howner) into howner;
  select user_id into owner from public.family_members where family_id = fam order by joined_at limit 1;
  if owner is not null then
    nid := encode(gen_random_bytes(8), 'hex');
    insert into public.children (id, user_id, family_id, name, cls, school, nicks, color)
      select nid, owner, fam, name, cls, school, nicks, color from public.children where id = cid;
    -- a) Co zapsali ostatní (domovská rodina, případně další domácnosti): kopie do druhé domácnosti
    insert into public.items
      select (jsonb_populate_record(null::public.items, to_jsonb(i) || jsonb_build_object(
        'id', substr(md5(i.id || nid), 1, 20), 'family_id', fam, 'child_id', nid, 'user_id', owner, 'source_id', null,
        'parent_id', case when exists (select 1 from public.items p where p.id = i.parent_id and p.child_id = cid and p.family_id <> fam)
                          then substr(md5(i.parent_id || nid), 1, 20) else '' end))).*
      from public.items i where i.child_id = cid and i.family_id <> fam
      on conflict (id) do nothing;
    -- b) Co zapsala druhá domácnost: kopie domovské rodině, originál zůstane druhé domácnosti u její kopie dítěte
    insert into public.items
      select (jsonb_populate_record(null::public.items, to_jsonb(i) || jsonb_build_object(
        'id', substr(md5(i.id || cid || nid), 1, 20), 'family_id', home, 'user_id', howner, 'source_id', null,
        'parent_id', case when exists (select 1 from public.items p where p.id = i.parent_id and p.child_id = cid and p.family_id = fam)
                          then substr(md5(i.parent_id || cid || nid), 1, 20) else i.parent_id end))).*
      from public.items i where i.child_id = cid and i.family_id = fam
      on conflict (id) do nothing;
    -- úkol druhé domácnosti navázaný na akci domovské rodiny (např. „odvézt na plavání“) se naváže na kopii
    update public.items i set parent_id = substr(md5(i.parent_id || nid), 1, 20)
      where i.family_id = fam and i.parent_id <> '' and exists (select 1 from public.items p where p.id = i.parent_id and p.child_id = cid and p.family_id <> fam);
    update public.items set child_id = nid where child_id = cid and family_id = fam;
    update public.member_names set child_id = nid where child_id = cid and user_id in (select user_id from public.family_members where family_id = fam);
    update public.family_members set kids = array_replace(kids, cid, nid) where family_id = fam;
    update public.school_links set child_id = nid where child_id = cid and user_id in (select user_id from public.family_members where family_id = fam);
  end if;
  delete from public.child_shares where child_id = cid and family_id = fam;
end $$;
revoke execute on function public.release_child(text, uuid) from public, anon, authenticated;

create or replace function public.unshare_child(cid text, fam uuid) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family();
begin
  if f is null or fam is null or public.my_role() <> 'full' then raise exception 'not_allowed'; end if;
  -- domovská rodina přestane sdílet s druhou, nebo druhá domácnost sama odejde
  if not (fam = f or exists (select 1 from public.children where id = cid and family_id = f)) then raise exception 'not_allowed'; end if;
  perform public.release_child(cid, fam);
end $$;

-- Před zrušením posledního účtu rodiny: druhé domácnosti si nechají své kopie společných dětí
create or replace function public.release_family_kids(fam uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  for s in select cs.child_id, cs.family_id from public.child_shares cs join public.children c on c.id = cs.child_id where c.family_id = fam loop
    perform public.release_child(s.child_id, s.family_id);
  end loop;
end $$;
revoke execute on function public.release_family_kids(uuid) from public, anon, authenticated;
grant execute on function public.release_child(text, uuid), public.release_family_kids(uuid) to service_role;

-- Spojit dva stejné členy: i když jeden z nich je společné dítě od druhé domácnosti
create or replace function public.merge_members(keep text, drop_id text) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.my_family();
begin
  if f is null or keep = drop_id or public.my_role() <> 'full' then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.children where id = drop_id and family_id = f) then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.children where id = keep and (family_id = f or public.my_kid(keep))) then raise exception 'not_allowed'; end if;
  if exists (select 1 from public.child_shares where child_id = drop_id) then raise exception 'not_allowed'; end if;
  update public.items set child_id = keep where child_id = drop_id and family_id = f;
  update public.family_members set self_child_id = keep where self_child_id = drop_id and family_id = f;
  update public.family_members set kids = array_replace(kids, drop_id, keep) where family_id = f;
  update public.school_links set child_id = keep where child_id = drop_id;
  delete from public.member_names where child_id = drop_id;
  delete from public.children where id = drop_id and family_id = f;
end $$;

grant execute on function public.my_kid(text), public.coparent_kids(), public.create_invite(text, text[]),
  public.invite_info(text), public.join_family(text), public.unshare_child(text, uuid), public.merge_members(text, text) to authenticated;

-- Soukromé položky vidí a mění jen účet, který je vytvořil.
drop policy if exists "private items owner" on public.items;
create policy "private items owner" on public.items as restrictive for all to authenticated
  using (not is_private or user_id = auth.uid())
  with check (not is_private or user_id = auth.uid());

create or replace function public.source_visible_for_current_user(source_key text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from public.items i
    where i.source_id::text = source_key and i.is_private and i.user_id is distinct from auth.uid()
  )
$$;
revoke execute on function public.source_visible_for_current_user(text) from public, anon;
grant execute on function public.source_visible_for_current_user(text) to authenticated, service_role;

drop policy if exists "private sources owner" on public.sources;
create policy "private sources owner" on public.sources as restrictive for all to authenticated
  using (public.source_visible_for_current_user(id::text))
  with check (public.source_visible_for_current_user(id::text));
drop policy if exists "private source files owner" on storage.objects;
create policy "private source files owner" on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'sources' or public.source_visible_for_current_user((storage.foldername(name))[2]))
  with check (bucket_id <> 'sources' or public.source_visible_for_current_user((storage.foldername(name))[2]));

create or replace function public.remove_share_for_private_item() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.is_private then delete from public.item_shares where item_id = new.id; end if;
  return new;
end $$;
drop trigger if exists remove_share_for_private_item on public.items;
create trigger remove_share_for_private_item after insert or update on public.items
  for each row execute function public.remove_share_for_private_item();

-- Kdo záznam naposledy upravil a kdo úkol vyřídil (kdo-upravil.sql)
alter table public.items add column if not exists edited_by uuid references auth.users on delete set null;
alter table public.items add column if not exists edited_at timestamptz;
alter table public.items add column if not exists done_by uuid references auth.users on delete set null;
alter table public.items add column if not exists done_at timestamptz;

-- Zapisuje databáze sama. Jen u změn přímo z aplikace (role authenticated): server si autora doplní sám (lib/item-author.ts)
-- a hromadné přesuny (spojení členů, odchod z rodiny) úprava nejsou. Proto záměrně bez security definer.
create or replace function public.set_item_author() returns trigger
language plpgsql set search_path = public as $$
declare
  -- Co není úprava obsahu: vyřízení, vlastní připomínka, kontrola po AI a vnitřní údaje
  skip text[] := array['id','user_id','family_id','created_ms','source','source_id','review','remind','remind_user_id','handler_id',
    'done','done_dates','edited_by','edited_at','done_by','done_at'];
begin
  if current_user = 'authenticated' then
    new.edited_by := old.edited_by; new.edited_at := old.edited_at;
    new.done_by := old.done_by; new.done_at := old.done_at;
    if (to_jsonb(new) - skip) is distinct from (to_jsonb(old) - skip) then
      new.edited_by := auth.uid(); new.edited_at := now();
    end if;
    if new.done and not old.done then new.done_by := auth.uid(); new.done_at := now(); end if;
  end if;
  if not new.done then new.done_by := null; new.done_at := null; end if;
  return new;
end $$;
drop trigger if exists items_author on public.items;
create trigger items_author before update on public.items
  for each row execute function public.set_item_author();

-- Nová databáze: po tomhle souboru a po vic-lidi.sql spustit i pristup-chuvy.sql (co vidí chůva a babička, barva po připojení k rodině)

-- Úplně nakonec zmeny-rodiny.sql, soubeh-a-email.sql a rychlost-a-prava.sql: novější podoba funkcí a pravidel, než je tady.
-- Celé pořadí souborů je ve scripts/db/poradi.txt

-- Ať Data API hned ví o nových sloupcích
notify pgrst, 'reload schema';
