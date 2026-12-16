// POST /api/plan { sku, token }: aplikace koupila v Google Play tarif nebo Lojzíky navíc (lib/billing.js).
// Server nákup ověří u Googlu (lib/play.ts), přidělí ho účtu a vrátí nový stav Lojzíků.
// Stejnou cestou aplikace po otevření obnoví nákupy, o kterých server ještě neví (např. po výpadku signálu).
import { adminClient, isAnon, registerOnly, userFromRequest } from "@/lib/supabase-server";
import { quota, quotaJson } from "@/lib/lojzik";
import { PlayError, playConfigured, verifyPurchase } from "@/lib/play";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (isAnon(user)) return registerOnly();
  if (!playConfigured()) return Response.json({ error: "billing_off" }, { status: 503 });
  const body = await req.json().catch(() => ({}));
  const sku = typeof body.sku === "string" ? body.sku : "";
  const token = typeof body.token === "string" ? body.token : "";
  const db = adminClient();
  try {
    const r = await verifyPurchase(db, user.id, sku, token);
    if (!r.ok) {
      console.error("plan verify refused", r.error, sku);
      return Response.json({ error: r.error, renewing: !!r.renewing }, { status: r.error === "other_account" ? 409 : 400 });
    }
    return Response.json({ ...r, quota: quotaJson(await quota(db, user)) });
  } catch (e) {
    console.error("plan verify failed", e);
    return Response.json({ error: e instanceof PlayError ? e.code : "failed" }, { status: 502 });
  }
}
