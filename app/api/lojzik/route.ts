// GET /api/lojzik: kolik Lojzíků (použití AI) má přihlášený uživatel použito a zbývá.
// ?history=1 přidá přehled, na co byla AI použita (nejnovější nahoře).
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { quota, quotaJson } from "@/lib/lojzik";

export async function GET(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  const db = adminClient();
  const q = await quota(db, user);
  if (!new URL(req.url).searchParams.get("history")) return Response.json(quotaJson(q));
  const r = await db.from("ai_usage").select("id,created_at,kind,label,source_id").eq("user_id", user.id)
    .order("created_at", { ascending: false }).limit(200);
  return Response.json({ ...quotaJson(q), history: r.error ? [] : r.data });
}
