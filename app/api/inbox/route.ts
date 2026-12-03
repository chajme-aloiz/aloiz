// PATCH /api/inbox: po schválení nebo smazání jedné položky ze školního systému (karta „Našel jsem…“)
// si várka v inboxu nechá jen to, co ještě čeká. Aplikace sama inbox upravovat nesmí (jen číst a mazat),
// proto přes server. Prázdná várka se smaže.
import { adminClient, userFromRequest } from "@/lib/supabase-server";

export async function PATCH(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  let body: { id?: unknown; items?: unknown };
  try { body = await req.json(); } catch { return Response.json({ error: "bad" }, { status: 400 }); }
  const id = typeof body.id === "string" ? body.id : "";
  const items = Array.isArray(body.items) ? body.items.slice(0, 200) : null;
  if (!id || !items) return Response.json({ error: "bad" }, { status: 400 });
  const db = adminClient();
  const r = items.length
    ? await db.from("inbox").update({ items }).eq("id", id).eq("user_id", user.id)
    : await db.from("inbox").delete().eq("id", id).eq("user_id", user.id);
  if (r.error) { console.error("inbox patch failed", r.error.message); return Response.json({ error: "failed" }, { status: 500 }); }
  return Response.json({ ok: true });
}
