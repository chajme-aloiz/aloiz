// Kronika na serveru (22. 12. 2026): kdo modul má, export dat a zrušení účtu. Tabulky a úložiště supabase/kronika.sql.
// Zápisy a fotky čte a ukládá aplikace přímo, kdo co vidí hlídá databáze (RLS).
import type { SupabaseClient } from "@supabase/supabase-js";

/** Od kterého tarifu je Kronika (2 = Zlatá klasika: osobní + rodinná, 1 fotka u zápisu; 3 = Jedu bomby: kolik chce, 5 fotek) */
export const CHRONICLE_TIER = 2;
const MORE_TIER = 3;

type Chronicle = { id: string; user_id: string; name: string; kind: string; shared: boolean; everyone: boolean; viewers: string[] };
type Photo = { path?: string; thumb?: string };
type Entry = { id: string; user_id: string; chronicle_id: string; day: string; title: string; body: string; place: string; people: string[]; photos: Photo[]; created_at: string };

/** Bez spuštěného kronika.sql tabulky chybí a modul se neukáže */
const missing = (e: { code?: string } | null) => e?.code === "42P01" || e?.code === "PGRST205";
const missingFn = (e: { code?: string } | null) => e?.code === "42883" || e?.code === "PGRST202";

/** Kroniky, které účet vidí (stejné pravidlo jako can_see_chronicle v databázi). null = tabulka chybí nebo chyba. */
async function visibleChronicles(db: SupabaseClient, userId: string) {
  const fam = await db.from("family_members").select("family_id,role").eq("user_id", userId).maybeSingle();
  const own = db.from("chronicles").select("id,user_id,name,kind,shared,everyone,viewers");
  const f = fam.data?.family_id as string | undefined;
  const r = await (f ? own.or(`user_id.eq.${userId},family_id.eq.${f}`) : own.eq("user_id", userId));
  if (r.error) return { list: null, error: r.error };
  const full = fam.data?.role !== "read";
  return { list: (r.data as Chronicle[]).filter((c) => c.user_id === userId || (c.shared && (c.viewers.includes(userId) || (c.everyone && full)))), error: null };
}

/** Příznaky pro aplikaci (/api/lojzik). tier = tarif účtu; bez tarifu jde číst, co už v kronice je. */
export async function chronicleFlags(db: SupabaseClient, userId: string, tier: number) {
  const { list, error } = await visibleChronicles(db, userId);
  if (!list) {
    if (!missing(error)) console.error("chronicles load failed", error?.message);
    return {};
  }
  if (tier >= CHRONICLE_TIER) return { chronicle: true, chronicleAdd: true, chroniclePhotos: tier >= MORE_TIER ? 5 : 1, ...(tier >= MORE_TIER ? { chronicleMore: true } : {}) };
  if (!list.length) return {};
  const n = await db.from("chronicle_entries").select("id", { count: "exact", head: true }).in("chronicle_id", list.map((c) => c.id));
  return !n.error && (n.count || 0) > 0 ? { chronicle: true } : {};
}

/** Fotka smí patřit jen k tomuto zápisu: cesta <účet>/<zápis>/<soubor> (cesty ukládá aplikace, server jim nevěří) */
const ownPath = (p: string | undefined, entryId: string): p is string => !!p && p.split("/").length === 3 && p.split("/")[1] === entryId;

/** Kroniky, které účet vidí, se zápisy a odkazy na fotky (Stáhnout moje data). null = chyba, [] = nic nebo modul chybí. */
export async function exportChronicles(db: SupabaseClient, userId: string, seconds: number) {
  const { list, error } = await visibleChronicles(db, userId);
  if (!list) {
    if (missing(error)) return [];
    console.error("export chronicles failed", error?.message);
    return null;
  }
  if (!list.length) return [];
  const entries: Entry[] = [];
  for (let from = 0; ; from += 1000) {
    const r = await db.from("chronicle_entries").select("id,user_id,chronicle_id,day,title,body,place,people,photos,created_at")
      .in("chronicle_id", list.map((c) => c.id)).order("day").order("id").range(from, from + 999);
    if (r.error) { console.error("export chronicle entries failed", r.error.message); return null; }
    entries.push(...(r.data as Entry[]));
    if (r.data.length < 1000) break;
  }
  const paths = entries.flatMap((e) => e.photos.map((p) => p.path).filter((p) => ownPath(p, e.id))) as string[];
  const links = new Map<string, string>();
  for (let i = 0; i < paths.length; i += 500) {
    const r = await db.storage.from("chronicle").createSignedUrls(paths.slice(i, i + 500), seconds);
    if (r.error) { console.error("export chronicle photos failed", r.error.message); return null; }
    for (const x of r.data) if (x.path && x.signedUrl) links.set(x.path, x.signedUrl);
  }
  return list.map((c) => ({
    id: c.id, name: c.name, kind: c.kind, shared: c.shared,
    entries: entries.filter((e) => e.chronicle_id === c.id).map((e) => ({
      day: e.day, title: e.title, text: e.body, place: e.place, member_ids: e.people, written_by_me: e.user_id === userId, created_at: e.created_at,
      photos: e.photos.map((p) => (p.path && links.get(p.path)) || "").filter(Boolean),
    })),
  }));
}

/** Zrušení účtu: společné zápisy předá rodině a smaže fotky, které po účtu nemají zůstat. false = nepovedlo se, účet zatím nemazat. */
export async function releaseChronicles(db: SupabaseClient, userId: string): Promise<boolean> {
  const r = await db.rpc("release_chronicles", { u: userId });
  if (r.error) {
    if (missingFn(r.error)) return true; // kronika.sql ještě neběželo
    console.error("release chronicles failed", r.error.message);
    return false;
  }
  const files = await db.rpc("chronicle_files_to_delete", { u: userId });
  if (files.error) { console.error("chronicle files list failed", files.error.message); return false; }
  const list = (files.data || []) as string[];
  for (let i = 0; i < list.length; i += 100) {
    const { error } = await db.storage.from("chronicle").remove(list.slice(i, i + 100));
    if (error) { console.error("chronicle files delete failed", error.message); return false; }
  }
  return true;
}
