// Smazání účtu i se všemi daty. Tabulky se smažou samy (on delete cascade), soubory v úložišti mažeme zvlášť.
// Když je v rodině ještě někdo další, společné záznamy mu zůstanou (převedou se na něj).
// Používá ho zrušení účtu (/api/account) i úklid neregistrovaných účtů na zkoušku (lib/trial.ts).
import type { SupabaseClient } from "@supabase/supabase-js";
import { familiesOf } from "@/lib/family";
import { releaseChronicles } from "@/lib/chronicle-server";
import { releaseExpenses } from "@/lib/expenses-server";
import { handDocs } from "@/lib/hlidac-server";
import { handPocket } from "@/lib/pocket-server";
import { handHabits } from "@/lib/habits-server";

export async function deleteAccount(db: SupabaseClient, user: { id: string }): Promise<boolean> {
  // Společná rodina: záznamy, které rodič přidal, převést na jiného dospělého z rodiny
  const keep = new Set<string>();
  const family = (await familiesOf(db, [user.id])).get(user.id);
  if (family) {
    // Jen dospělý s plným přístupem: chůvě nebo babičce s přístupem ke čtení se cizí rodina nepředává
    const { data: others, error: othersErr } = await db.from("family_members").select("*").eq("family_id", family).neq("user_id", user.id).order("joined_at");
    if (othersErr) { console.error("account family failed", othersErr.message); return false; }
    const heir = (others || []).find((m) => (m.role || "full") === "full")?.user_id as string | undefined;
    if (heir) {
      for (const table of ["children", "items", "sources"]) {
        const r = await db.from(table).update({ user_id: heir }).eq("user_id", user.id).eq("family_id", family);
        if (r.error) { console.error("account handover failed", table, r.error.message); return false; }
      }
      if (!await handDocs(db, user.id, heir, family)) return false;
      if (!await handPocket(db, user.id, heir, family)) return false;
      if (!await handHabits(db, user.id, heir, family)) return false;
      const { data: shared } = await db.from("sources").select("files").eq("family_id", family);
      for (const s of shared || []) for (const f of (s.files || []) as { path?: string }[]) if (f.path) keep.add(f.path);
    } else {
      // Střídavá péče: druhá domácnost si nechá vlastní kopii společných dětí se vším, co sama zapsala
      const r = await db.rpc("release_family_kids", { fam: family });
      if (r.error && !/release_family_kids|schema cache/i.test(r.error.message)) {
        console.error("release shared kids failed", r.error.message); return false;
      }
    }
  }

  // Fotky a PDF: cesty jsou uložené u zdrojů, navíc projdeme složku uživatele
  const paths = new Set<string>();
  const { data: sources } = await db.from("sources").select("files").eq("user_id", user.id);
  for (const s of sources || []) for (const f of (s.files || []) as { path?: string }[]) if (f.path) paths.add(f.path);
  const { data: dirs, error: dirErr } = await db.storage.from("sources").list(user.id, { limit: 1000 });
  if (dirErr) { console.error("account files list failed", dirErr.message); return false; }
  for (const d of dirs || []) {
    const { data: files, error } = await db.storage.from("sources").list(user.id + "/" + d.name, { limit: 1000 });
    if (error) { console.error("account files list failed", error.message); return false; }
    for (const f of files || []) paths.add(user.id + "/" + d.name + "/" + f.name);
  }
  const list = [...paths].filter((p) => p.startsWith(user.id + "/") && !keep.has(p));
  // Soubory musí opravdu zmizet dřív, než smažeme účet (potom by po nich nezůstala stopa a ležely by v úložišti navždy).
  // Když se to nepovede, účet zůstane a smazání se zopakuje (tlačítko znovu, úklid zkoušek při dalším běhu).
  for (let i = 0; i < list.length; i += 100) {
    const { error } = await db.storage.from("sources").remove(list.slice(i, i + 100));
    if (error) { console.error("account files delete failed", error.message); return false; }
  }

  // Kronika: společné zápisy zůstanou rodině, osobní deník a jeho fotky zmizí s účtem
  if (!await releaseChronicles(db, user.id)) return false;
  // Výdaje: rodinné pohyby zůstanou rodině, soukromé zmizí s účtem
  if (!await releaseExpenses(db, user.id)) return false;

  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) { console.error("account delete failed", error.message); return false; }
  return true;
}
