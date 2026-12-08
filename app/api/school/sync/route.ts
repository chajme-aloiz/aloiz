// POST /api/school/sync {id}: stáhnout teď (tlačítko v Nastavení). Jinak se stahuje samo každé 4 hodiny.
import { adminClient, emailAllowed, userFromRequest, isAnon, registerOnly } from "@/lib/supabase-server";
import { syncLink, type SchoolLink } from "@/lib/school-sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (isAnon(user)) return registerOnly(); // zkouška bez registrace
  if (!emailAllowed(user.email)) return Response.json({ error: "not_allowed" }, { status: 403 });
  const { id } = (await req.json().catch(() => ({}))) as { id?: string };
  const db = adminClient();
  const { data } = await db.from("school_links").select("*").eq("id", String(id || "")).eq("user_id", user.id).not("system", "in", "(strava,icanteen,webkredit)").maybeSingle();
  if (!data) return Response.json({ error: "not_found" }, { status: 404 });
  const link = data as SchoolLink;
  // Ochrana před opakovaným klepáním: nejvýš jednou za minutu
  if (link.last_sync && Date.now() - new Date(link.last_sync).getTime() < 60_000) return Response.json({ ok: true, status: "ok", found: 0, saved: 0, recent: true });
  return Response.json(await syncLink(db, link));
}
