-- Aloiz: ke každému použití AI (Lojzíku) ukládat model a spotřebované tokeny, aby šla spočítat cena po uživatelích.
-- Spusť jednou v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
alter table public.ai_usage add column if not exists model text not null default '';
alter table public.ai_usage add column if not exists input_tokens integer not null default 0;
alter table public.ai_usage add column if not exists output_tokens integer not null default 0;
alter table public.ai_usage add column if not exists tokens jsonb not null default '{}';  -- {"model": {"in": N, "out": N}}

notify pgrst, 'reload schema';
