// DELETE /api/account: zruší účet přihlášeného rodiče a smaže všechna jeho data.
// Tabulky se smažou samy (on delete cascade), soubory v úložišti mažeme zvlášť.
// Když je v rodině ještě někdo další, společné záznamy mu zůstanou (převedou se na něj).
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { familiesOf } from "@/lib/family";

export async function DELETE(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  const db = adminClient();

  // Společná rodina: záznamy, které rodič přidal, převést na jiného dospělého z rodiny
  const keep = new Set<string>();
  const family = (await familiesOf(db, [user.id])).get(user.id);
  if (family) {
    const { data: others } = await db.from("family_members").select("user_id").eq("family_id", family).neq("user_id", user.id).limit(1);
    const heir = others?.[0]?.user_id as string | undefined;
    if (heir) {
      for (const table of ["children", "items", "sources"]) {
        const r = await db.from(table).update({ user_id: heir }).eq("user_id", user.id).eq("family_id", family);
        if (r.error) { console.error("account handover failed", table, r.error.message); return Response.json({ error: "failed" }, { status: 500 }); }
      }
      const { data: shared } = await db.from("sources").select("files").eq("family_id", family);
      for (const s of shared || []) for (const f of (s.files || []) as { path?: string }[]) if (f.path) keep.add(f.path);
    } else {
      // Střídavá péče: druhá domácnost si nechá vlastní kopii společných dětí se vším, co sama zapsala
      const r = await db.rpc("release_family_kids", { fam: family });
      if (r.error && !/release_family_kids|schema cache/i.test(r.error.message)) {
        console.error("release shared kids failed", r.error.message); return Response.json({ error: "failed" }, { status: 500 });
      }
    }
  }

  // Fotky a PDF: cesty jsou uložené u zdrojů, navíc projdeme složku uživatele
  const paths = new Set<string>();
  const { data: sources } = await db.from("sources").select("files").eq("user_id", user.id);
  for (const s of sources || []) for (const f of (s.files || []) as { path?: string }[]) if (f.path) paths.add(f.path);
  const { data: dirs } = await db.storage.from("sources").list(user.id, { limit: 1000 });
  for (const d of dirs || []) {
    const { data: files } = await db.storage.from("sources").list(user.id + "/" + d.name, { limit: 1000 });
    for (const f of files || []) paths.add(user.id + "/" + d.name + "/" + f.name);
  }
  const list = [...paths].filter((p) => p.startsWith(user.id + "/") && !keep.has(p));
  for (let i = 0; i < list.length; i += 100) await db.storage.from("sources").remove(list.slice(i, i + 100));

  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) { console.error("account delete failed", error.message); return Response.json({ error: "failed" }, { status: 500 }); }
  return Response.json({ ok: true });
}
