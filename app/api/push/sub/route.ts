// POST /api/push/sub: uloží odběr upozornění tohoto zařízení k přihlášenému rodiči.
// Přes server proto, aby se zařízení dalo „převzít“: když se na stejném počítači přihlásí jiný účet,
// upozornění pak chodí tomu, kdo je přihlášený teď (přímý zápis to kvůli oprávněním nedovolí).
import { adminClient, userFromRequest, isAnon, registerOnly } from "@/lib/supabase-server";

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (isAnon(user)) return registerOnly(); // zkouška bez registrace
  const b = await req.json().catch(() => ({}));
  const endpoint = String(b?.endpoint || ""), p256dh = String(b?.p256dh || ""), auth = String(b?.auth || "");
  if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000 || !p256dh || !auth || p256dh.length > 200 || auth.length > 100)
    return Response.json({ error: "bad" }, { status: 400 });
  const device = String(b?.device || "").slice(0, 40);
  const { error } = await adminClient().from("push_subs")
    .upsert({ endpoint, p256dh, auth, device, user_id: user.id }, { onConflict: "endpoint" });
  if (error) { console.error(error); return Response.json({ error: "db" }, { status: 500 }); }
  return Response.json({ ok: true });
}
