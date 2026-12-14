-- Počítadlo aktivních uživatelů na /admin: kdo a v kterou hodinu otevřel Aloize.
-- Spusť jednou v Supabase > SQL Editor. Dokud to neproběhne, počítadlo vidí jen přihlášení, přidané záznamy, čtení AI apod.
-- Ukládá se jen ID účtu a celá hodina (žádný obsah, zařízení ani IP), nejvýš jeden řádek za hodinu. Starší než 13 měsíců se maže.

create table if not exists public.app_seen (
  user_id uuid not null references auth.users on delete cascade,
  hour timestamptz not null,
  primary key (user_id, hour)
);
create index if not exists app_seen_hour on public.app_seen (hour);
alter table public.app_seen enable row level security;
revoke all on public.app_seen from anon, authenticated;
grant all on public.app_seen to service_role;

-- Apka volá při otevření (nejvýš jednou za hodinu). Čas bere server, ne telefon.
create or replace function public.app_seen()
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return; end if;
  insert into public.app_seen (user_id, hour) values (auth.uid(), date_trunc('hour', now())) on conflict do nothing;
  delete from public.app_seen where user_id = auth.uid() and hour < now() - interval '13 months';
end;
$$;
revoke all on function public.app_seen() from public, anon;
grant execute on function public.app_seen() to authenticated;
