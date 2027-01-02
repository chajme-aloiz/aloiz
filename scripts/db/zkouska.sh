#!/bin/bash
# Postaví databázi ze souborů supabase/*.sql (pořadí v poradi.txt) a pustí zkoušku rodiny.
# Potřebuje čistou zkušební databázi supabase/postgres v DATABASE_URL (účet supabase_admin). NIKDY nespouštět na ostré.
set -euo pipefail
cd "$(dirname "$0")/../.."
case "${DATABASE_URL:?}" in *@localhost:*|*@127.0.0.1:*|*@db:*) ;; *) echo "Jen místní zkušební databáze."; exit 1;; esac
run() { psql "$DATABASE_URL" -q -v ON_ERROR_STOP=1 -f "$1" > /tmp/sql.log 2>&1 || { echo "CHYBA v $1"; grep -A5 ERROR /tmp/sql.log; exit 1; }; }
run scripts/db/pred.sql
while read -r f; do run "supabase/$f"; done < scripts/db/poradi.txt
# Poslední skript musí jít spustit znovu
run "supabase/$(tail -1 scripts/db/poradi.txt)"
# Nový SQL soubor nesmí v pořadí chybět (výjimky: jednorázové opravy běžící databáze)
for f in supabase/*.sql; do b=$(basename "$f"); grep -qx "$b" scripts/db/poradi.txt || [[ " rodina.sql upozorneni-na-minutu.sql " == *" $b "* ]] || { echo "Chybí v scripts/db/poradi.txt: $b"; exit 1; }; done
# Kontrola ostré databáze (kontrola-stavu.sql) musí odpovídat souborům; po změně SQL ji obnoví: ZAPSAT=1 scripts/db/zkouska.sh
psql "$DATABASE_URL" -q -v ON_ERROR_STOP=1 -f scripts/db/kontrola.sql > /tmp/kontrola-stavu.sql
[ -z "${ZAPSAT:-}" ] || cp /tmp/kontrola-stavu.sql scripts/db/kontrola-stavu.sql
diff -q /tmp/kontrola-stavu.sql scripts/db/kontrola-stavu.sql || { echo "scripts/db/kontrola-stavu.sql je zastaralá, pusť: ZAPSAT=1 scripts/db/zkouska.sh"; diff /tmp/kontrola-stavu.sql scripts/db/kontrola-stavu.sql | head -20; exit 1; }
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/db/rodina.test.sql 2>&1 | tee /tmp/rodina.log | grep -E "OK |NEPROŠLO|ERROR" || true
! grep -qE "ERROR|NEPROŠLO" /tmp/rodina.log && grep -q "OK přesun k cizímu" /tmp/rodina.log
