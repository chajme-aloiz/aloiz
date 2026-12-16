// GET /api/lojzik: kolik Lojzíků (použití AI) má přihlášený uživatel použito a zbývá.
// ?history=1 přidá přehled, na co byla AI použita (nejnovější nahoře).
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { quota, quotaJson } from "@/lib/lojzik";
import { receiptsOn } from "@/lib/receipts";
import { isAdmin } from "@/lib/link-health";
import { accountTag, playConfigured } from "@/lib/play";

/** Má rodina uložené účtenky? Po skončení tarifu zůstanou ke čtení. */
async function hasReceipts(db: ReturnType<typeof adminClient>, userId: string) {
  const fam = await db.from("family_members").select("family_id").eq("user_id", userId).maybeSingle();
  const q = db.from("receipts").select("id", { count: "exact", head: true });
  const r = await (fam.data?.family_id ? q.eq("family_id", fam.data.family_id) : q.eq("user_id", userId));
  return !r.error && (r.count || 0) > 0;
}

export async function GET(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  const db = adminClient();
  const q = await quota(db, user);
  // admin: true jen pro správce (ADMIN_EMAILS), aplikace pak v menu ukáže odkaz na /admin
  const base = { ...quotaJson(q), ...(isAdmin(user.email) ? { admin: true } : {}), ...(receiptsOn(user.email) || q.plan || await hasReceipts(db, user.id) ? { receipts: true } : {}),
    // Nákup tarifů: jen když je placení nastavené (GOOGLE_PLAY_SERVICE_ACCOUNT); tag = kód účtu pro Google Play
    ...(playConfigured() && !user.is_anonymous ? { shop: true, tag: accountTag(user.id) } : {}) };
  if (!new URL(req.url).searchParams.get("history")) return Response.json(base);
  const r = await db.from("ai_usage").select("id,created_at,kind,label,source_id").eq("user_id", user.id)
    .order("created_at", { ascending: false }).limit(200);
  return Response.json({ ...base, history: r.error ? [] : r.data });
}
