-- Jednorázoví Lojzíci navíc (dárek nebo dokoupení). Nepropadají, berou se až po měsíčních.
-- Spusť jednou v Supabase > SQL Editor (bezpečné spustit znovu).

alter table public.ai_plans add column if not exists bonus integer not null default 0;
-- Kdo má jen bonus, nemusí mít vlastní měsíční limit (prázdné = výchozí AI_LIMIT)
alter table public.ai_plans alter column ai_limit drop not null;

-- Ubere jednoho Lojzíka navíc (volá server, když měsíční došli)
create or replace function public.use_lojzik_bonus(uid uuid) returns void
language sql security definer set search_path = public as $$
  update public.ai_plans set bonus = bonus - 1, updated_at = now() where user_id = uid and bonus > 0;
$$;
revoke all on function public.use_lojzik_bonus(uuid) from public, anon, authenticated;
grant execute on function public.use_lojzik_bonus(uuid) to service_role;
