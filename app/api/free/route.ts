// GET /api/free?from=&to=: soukromé akce ostatních členů rodiny pro Najít volno. Jen kdo a kdy, bez názvu.
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { privateBusy } from "@/lib/free-server";
import { daysBetween } from "@/lib/span.js";

export const dynamic = "force-dynamic";
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  const p = new URL(req.url).searchParams, from = p.get("from") || "", to = p.get("to") || "";
  if (!DAY.test(from) || !DAY.test(to) || !(daysBetween(from, to) >= 0 && daysBetween(from, to) <= 400)) return Response.json({ error: "bad_input" }, { status: 400 });
  try {
    return Response.json({ busy: await privateBusy(adminClient(), user.id, from, to) }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("free failed", e instanceof Error ? e.message : e);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
