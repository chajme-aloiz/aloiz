-- Placené tarify přes Google Play: nákupy (předplatné i jednorázoví Lojzíci) ověřené serverem u Googlu.
-- Spusť jednou v Supabase > SQL Editor (bezpečné spustit znovu). Potřebuje lojzici.sql a lojzici-navic.sql.
-- Dokud to neproběhne, nákup v aplikaci skončí chybou a nikomu se nic nestrhne ani nepřidělí.

create table if not exists public.purchases (
  token text primary key,                 -- purchaseToken z Google Play (jedinečný pro nákup)
  user_id uuid references auth.users on delete set null,
  product_id text not null,               -- aloiz_tarif_1 … / lojzici_10
  kind text not null,                     -- 'sub' = předplatné, 'once' = jednorázový nákup
  state text not null default '',         -- ACTIVE, IN_GRACE_PERIOD, CANCELED, ON_HOLD, PAUSED, EXPIRED, PENDING, REPLACED, GRANTED
  expires_at timestamptz,                 -- do kdy je předplatné zaplacené
  auto_renew boolean,
  offer text,                             -- základní plán / nabídka (např. mesicne/uvod)
  order_id text,
  linked_token text,                      -- předchozí nákup při změně tarifu
  test boolean not null default false,    -- zkušební nákup (licenční tester)
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists purchases_user on public.purchases (user_id);

alter table public.purchases enable row level security;
drop policy if exists "purchases own read" on public.purchases;
create policy "purchases own read" on public.purchases for select using (user_id = auth.uid());
-- Zapisuje jen server (po ověření u Googlu)
grant select on public.purchases to authenticated;
grant all on public.purchases to service_role;

-- Jednorázový nákup Lojzíků: zapíše nákup a přičte Lojzíky navíc najednou a jen jednou (i když přijde dvakrát)
create or replace function public.grant_lojzici_once(tok text, uid uuid, pid text, n integer, oid text, is_test boolean, info jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into public.purchases (token, user_id, product_id, kind, state, order_id, test, raw)
    values (tok, uid, pid, 'once', 'GRANTED', oid, is_test, info)
    on conflict (token) do nothing;
  if not found then return false; end if;
  insert into public.ai_plans (user_id, ai_limit, bonus) values (uid, null, n)
    on conflict (user_id) do update set bonus = public.ai_plans.bonus + n, updated_at = now();
  return true;
end $$;
revoke all on function public.grant_lojzici_once(text, uuid, text, integer, text, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.grant_lojzici_once(text, uuid, text, integer, text, boolean, jsonb) to service_role;
