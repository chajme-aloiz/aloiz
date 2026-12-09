-- Aloiz: posílání zpráv přes Facebook Messenger (stránka Aloiz). Navazuje na supabase/whatsapp.sql
-- (tabulky wa_seen a wa_pending sdílí). Spusťte v Supabase > SQL Editor > New query > Run. Jde spustit i opakovaně.

-- Připojený účet Messengeru (PSID = číslo účtu jen pro stránku Aloiz) a jednorázový kód pro připojení
alter table public.profiles add column if not exists fb_psid text;
alter table public.profiles add column if not exists fb_code text;
alter table public.profiles add column if not exists fb_code_at timestamptz;
create unique index if not exists profiles_fb_psid_idx on public.profiles (fb_psid) where fb_psid is not null;
create index if not exists profiles_fb_code_idx on public.profiles (fb_code) where fb_code is not null;

-- Účet smí zapsat jen server po ověření kódem z Messengeru. Aplikace ho umí jen odpojit (smazat).
create or replace function public.guard_fb_psid() returns trigger language plpgsql as $$
begin
  if current_user not in ('service_role', 'postgres', 'supabase_admin') and new.fb_psid is not null
     and (tg_op = 'INSERT' or new.fb_psid is distinct from old.fb_psid) then
    raise exception 'fb_psid can only be set by the server';
  end if;
  return new;
end $$;
drop trigger if exists guard_fb_psid on public.profiles;
create trigger guard_fb_psid before insert or update on public.profiles
  for each row execute function public.guard_fb_psid();

notify pgrst, 'reload schema';
