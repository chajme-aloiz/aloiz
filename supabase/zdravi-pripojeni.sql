-- Semafor připojení (školní systémy a jídelny): kdy se naposledy stahovalo, kdy naposledy úspěšně a druh chyby.
-- Spustit jednou v Supabase > SQL Editor. Jde spustit i opakovaně, nic nesmaže.
alter table public.school_links add column if not exists last_try timestamptz;   -- poslední pokus o stažení
alter table public.school_links add column if not exists last_ok timestamptz;    -- poslední úspěšné stažení
alter table public.school_links add column if not exists fail_kind text;         -- null = OK; login | down | changed | part | other

-- Dosavadní úspěšná stažení školních systémů převzít jako poslední úspěch
update public.school_links set last_ok = last_sync where last_ok is null and last_sync is not null;
