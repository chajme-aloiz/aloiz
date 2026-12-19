// Approval queue writes go through the server; clients may read/delete inbox rows but cannot insert or update them directly.
// PATCH leaves only items that still await approval. Empty batches are removed.
import { adminClient, userFromRequest } from "@/lib/supabase-server";

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  let body: { source?: unknown; source_id?: unknown; items?: unknown };
  try { body = await req.json(); } catch { return Response.json({ error: "bad" }, { status: 400 }); }
  const source = typeof body.source === "string" ? body.source.slice(0, 200) : "";
  const sourceId = typeof body.source_id === "string" ? body.source_id : "";
  const items = Array.isArray(body.items) ? body.items.slice(0, 200) : null;
  if (!source || !items?.length || (sourceId && !/^[0-9a-f-]{36}$/i.test(sourceId))) return Response.json({ error: "bad" }, { status: 400 });
  const db = adminClient();
  if (sourceId) {
    const sourceRow = await db.from("sources").select("id").eq("id", sourceId).eq("user_id", user.id).maybeSingle();
    if (sourceRow.error) { console.error("inbox approval source check failed", sourceRow.error.message); return Response.json({ error: "failed" }, { status: 500 }); }
    if (!sourceRow.data) return Response.json({ error: "source" }, { status: 404 });
  }
  const r = await db.from("inbox").insert({
    user_id: user.id, source, items, approval: true,
    ...(sourceId ? { source_id: sourceId } : {}),
  }).select("id").single();
  if (r.error) { console.error("inbox approval create failed", r.error.message); return Response.json({ error: "failed" }, { status: 500 }); }
  return Response.json({ id: r.data.id });
}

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
