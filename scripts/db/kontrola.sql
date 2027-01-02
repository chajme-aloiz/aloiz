-- Z čisté databáze (všechny supabase/*.sql) vyrobí dotaz kontrola-stavu.sql: co má ostrá databáze obsahovat.
-- Pouští ho scripts/db/zkouska.sh. Funkce se porovnávají i obsahem, ostatní jen tím, jestli jsou.
\pset format unaligned
\pset tuples_only on
with ma(druh, nazev) as (
  select 'tabulka', c.relname || case when c.relrowsecurity then ' (pravidla zapnutá)' else '' end from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
  union all select 'sloupec', table_name || '.' || column_name from information_schema.columns where table_schema = 'public'
  union all select 'funkce', p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ') ' || md5(regexp_replace(p.prosrc, '\s+', ' ', 'g')) from pg_proc p
    where p.pronamespace = 'public'::regnamespace and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  union all select 'pravidlo', tablename || ': ' || policyname from pg_policies where schemaname in ('public', 'storage')
  union all select 'spouštěč', c.relname || ': ' || t.tgname from pg_trigger t join pg_class c on c.oid = t.tgrelid where c.relnamespace = 'public'::regnamespace and not t.tgisinternal
  union all select 'index', tablename || ': ' || indexname from pg_indexes where schemaname = 'public'
)
select $a$-- Kontrola, jestli databáze odpovídá kódu. Jen čte, nic nemění. Vyrobeno scripts/db/zkouska.sh, needitovat ručně.
-- Výsledek: jeden řádek „V pořádku“, nebo seznam toho, co chybí nebo je ve starší podobě.
with chce(druh, nazev) as (values
$a$ || string_agg(format('  (%L, %L)', druh, nazev), E',\n' order by druh collate "C", nazev collate "C") || $b$
), ma(druh, nazev) as (
  select 'tabulka', c.relname || case when c.relrowsecurity then ' (pravidla zapnutá)' else '' end from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
  union all select 'sloupec', table_name || '.' || column_name from information_schema.columns where table_schema = 'public'
  union all select 'funkce', p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ') ' || md5(regexp_replace(p.prosrc, '\s+', ' ', 'g')) from pg_proc p where p.pronamespace = 'public'::regnamespace
  union all select 'pravidlo', tablename || ': ' || policyname from pg_policies where schemaname in ('public', 'storage')
  union all select 'spouštěč', c.relname || ': ' || t.tgname from pg_trigger t join pg_class c on c.oid = t.tgrelid where c.relnamespace = 'public'::regnamespace and not t.tgisinternal
  union all select 'index', tablename || ': ' || indexname from pg_indexes where schemaname = 'public'
), chybi as (select druh, case when druh = 'funkce' then regexp_replace(nazev, ' [0-9a-f]{32}$', '') else nazev end as nazev from (select * from chce except select * from ma) x)
select druh as "Co", nazev as "Chybí nebo je starší" from chybi
union all select 'V pořádku', 'Databáze odpovídá kódu.' where not exists (select 1 from chybi)
order by 1, 2;$b$ from ma;
