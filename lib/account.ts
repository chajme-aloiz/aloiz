// Smazání účtu i se všemi daty. Tabulky se smažou samy (on delete cascade), soubory v úložišti mažeme zvlášť.
// Když je v rodině ještě někdo další, společné záznamy mu zůstanou (převezme je, supabase/zmeny-rodiny.sql).
// Používá ho zrušení účtu (/api/account) i úklid neregistrovaných účtů na zkoušku (lib/trial.ts).
import type { SupabaseClient } from "@supabase/supabase-js";
import { releaseChronicles } from "@/lib/chronicle-server";

export async function deleteAccount(db: SupabaseClient, user: { id: string }): Promise<boolean> {
  // Společné záznamy převezme jiný dospělý s plným přístupem, i v rodině, ze které člověk odešel dřív. Soukromé zmizí s účtem.
  // Střídavá péče: když po něm nikdo takový nezbude, druhá domácnost si nechá vlastní kopii společných dětí.
  const r = await db.rpc("prepare_account_delete", { u: user.id });
  if (r.error) { console.error("account handover failed", r.error.message); return false; }

  // Fotky a PDF leží ve složce <účet>/<zdroj>/. Zdroje, které převzal někdo jiný, si soubory nechají.
  const paths = new Set<string>();
  const { data: sources, error: srcErr } = await db.from("sources").select("id,files").eq("user_id", user.id);
  if (srcErr) { console.error("account sources failed", srcErr.message); return false; }
  // Zdroj převzatý dřív po někom jiném má soubory ve složce toho druhého (poznají se podle čísla zdroje v cestě)
  for (const s of sources || []) for (const f of (s.files || []) as { path?: string }[]) if (f.path && f.path.split("/")[1] === s.id) paths.add(f.path);
  const { data: dirs, error: dirErr } = await db.storage.from("sources").list(user.id, { limit: 1000 });
  if (dirErr) { console.error("account files list failed", dirErr.message); return false; }
  const names = (dirs || []).map((d) => d.name).filter((n) => /^[0-9a-f-]{36}$/i.test(n)), keep = new Set<string>();
  for (let i = 0; i < names.length; i += 100) {
    const { data, error } = await db.from("sources").select("id").in("id", names.slice(i, i + 100)).neq("user_id", user.id);
    if (error) { console.error("account files owner failed", error.message); return false; }
    for (const s of data || []) keep.add(s.id);
  }
  for (const d of dirs || []) {
    if (keep.has(d.name)) continue;
    const { data: files, error } = await db.storage.from("sources").list(user.id + "/" + d.name, { limit: 1000 });
    if (error) { console.error("account files list failed", error.message); return false; }
    for (const f of files || []) paths.add(user.id + "/" + d.name + "/" + f.name);
  }
  const list = [...paths];
  // Soubory musí opravdu zmizet dřív, než smažeme účet (potom by po nich nezůstala stopa a ležely by v úložišti navždy).
  // Když se to nepovede, účet zůstane a smazání se zopakuje (tlačítko znovu, úklid zkoušek při dalším běhu).
  for (let i = 0; i < list.length; i += 100) {
    const { error } = await db.storage.from("sources").remove(list.slice(i, i + 100));
    if (error) { console.error("account files delete failed", error.message); return false; }
  }

  // Kronika: společné zápisy zůstanou rodině, osobní deník a jeho fotky zmizí s účtem
  if (!await releaseChronicles(db, user.id)) return false;

  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) { console.error("account delete failed", error.message); return false; }
  return true;
}
