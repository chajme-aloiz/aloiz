-- Aloiz: posílání zpráv přes Telegram (bot Aloiz). Navazuje na supabase/whatsapp.sql
-- (tabulky wa_seen a wa_pending sdílí). Spusťte v Supabase > SQL Editor > New query > Run. Jde spustit i opakovaně.

-- Připojený chat Telegramu a jednorázový kód pro připojení
alter table public.profiles add column if not exists tg_chat text;
alter table public.profiles add column if not exists tg_code text;
alter table public.profiles add column if not exists tg_code_at timestamptz;
create unique index if not exists profiles_tg_chat_idx on public.profiles (tg_chat) where tg_chat is not null;
create index if not exists profiles_tg_code_idx on public.profiles (tg_code) where tg_code is not null;

-- Chat smí zapsat jen server po ověření kódem z Telegramu. Aplikace ho umí jen odpojit (smazat).
create or replace function public.guard_tg_chat() returns trigger language plpgsql as $$
begin
  if current_user not in ('service_role', 'postgres', 'supabase_admin') and new.tg_chat is not null
     and (tg_op = 'INSERT' or new.tg_chat is distinct from old.tg_chat) then
    raise exception 'tg_chat can only be set by the server';
  end if;
  return new;
end $$;
drop trigger if exists guard_tg_chat on public.profiles;
create trigger guard_tg_chat before insert or update on public.profiles
  for each row execute function public.guard_tg_chat();

notify pgrst, 'reload schema';
