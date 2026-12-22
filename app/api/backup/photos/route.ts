// POST /api/backup/photos: odkazy na stažení fotek z Kroniky pro noční zálohu (soukromý repozitář aloiz-zalohy).
// Záloha má přístup do databáze: zapíše otisk náhodného klíče do backup_tokens (supabase/kronika.sql, platí hodinu)
// a klíč pošle v hlavičce. Kdo do databáze nemůže, klíč nevytvoří. V repozitářích tak není žádný klíč k úložišti.
import { createHash } from "node:crypto";
import { adminClient } from "@/lib/supabase-server";

const MAX = 500;

export async function POST(req: Request) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
  if (token.length < 32) return Response.json({ error: "login" }, { status: 401 });
  const db = adminClient();
  const hash = createHash("sha256").update(token).digest("hex");
  const ok = await db.from("backup_tokens").select("hash").eq("hash", hash).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (ok.error || !ok.data) return Response.json({ error: "login" }, { status: 401 });
  const body = await req.json().catch(() => null) as { paths?: unknown } | null;
  const paths = Array.isArray(body?.paths) ? body.paths.filter((p): p is string => typeof p === "string") : [];
  if (!paths.length || paths.length > MAX) return Response.json({ error: "bad_input" }, { status: 400 });
  const r = await db.storage.from("chronicle").createSignedUrls(paths, 3600);
  if (r.error) { console.error("backup photos failed", r.error.message); return Response.json({ error: "failed" }, { status: 500 }); }
  return Response.json({ urls: r.data.map((x) => ({ path: x.path, url: x.signedUrl || "" })) }, { headers: { "cache-control": "no-store" } });
}
