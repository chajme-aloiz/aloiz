// POST /api/feedback: rodič nahlásí chybu nebo pošle nápad (Nastavení > Nahlásit chybu / nápad).
// Zpráva se uloží do tabulky feedback. Provozovatel (ADMIN_EMAILS) dostane upozornění do telefonu, má-li ho zapnuté,
// a e-mail na FEEDBACK_EMAIL (odesílá Postmark přes POSTMARK_SERVER_TOKEN).
import { adminClient, userFromRequest, isAnon, registerOnly } from "@/lib/supabase-server";
import { pushConfigured, sendToUser } from "@/lib/push";

const KINDS = ["bug", "idea", "other"] as const;
const LABEL: Record<(typeof KINDS)[number], string> = { bug: "Chyba", idea: "Nápad", other: "Zpráva" };

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (isAnon(user)) return registerOnly(); // zkouška bez registrace
  const body = await req.json().catch(() => ({}));
  const message = String(body.message || "").trim().slice(0, 5000);
  if (!message) return Response.json({ error: "empty" }, { status: 400 });
  const kind = (KINDS as readonly string[]).includes(body.kind) ? (body.kind as (typeof KINDS)[number]) : "other";
  const db = adminClient();

  // Ochrana proti zahlcení: nejvýš 20 zpráv za den od jednoho účtu
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count } = await db.from("feedback").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
  if ((count || 0) >= 20) return Response.json({ error: "limit" }, { status: 429 });

  const { error } = await db.from("feedback").insert({
    user_id: user.id, email: user.email || "", kind, message,
    lang: String(body.lang || "").slice(0, 8), device: (req.headers.get("user-agent") || "").slice(0, 300),
  });
  if (error) { console.error("feedback failed", error.message); return Response.json({ error: "failed" }, { status: 500 }); }

  // Upozornění provozovateli (česky, je to pro něj)
  const admins = (process.env.ADMIN_EMAILS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (admins.length && pushConfigured()) {
    const { data: rows } = await db.from("profiles").select("id,email").in("email", admins);
    const text = message.length > 140 ? message.slice(0, 137) + "…" : message;
    await Promise.all((rows || []).map((r) => sendToUser(db, r.id, { title: "Aloiz · " + LABEL[kind] + " od " + (user.email || "rodiče"), body: text, tag: "feedback" }).catch(() => 0)));
  }

  // E-mail provozovateli (adresa jde změnit ve Vercelu bez zásahu do kódu)
  const to = (process.env.FEEDBACK_EMAIL || "support@aloiz.eu").trim(), token = process.env.POSTMARK_SERVER_TOKEN;
  if (to && token) {
    try {
      const r = await fetch("https://api.postmarkapp.com/email", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json", "X-Postmark-Server-Token": token },
        body: JSON.stringify({
          From: (process.env.FEEDBACK_FROM || to).trim(), To: to, ReplyTo: user.email || undefined,
          Subject: "Aloiz · " + LABEL[kind] + " od " + (user.email || "rodiče"),
          TextBody: message + "\n\n---\nOd: " + (user.email || "?") + "\nJazyk: " + String(body.lang || "?").slice(0, 8)
            + "\nZařízení: " + (req.headers.get("user-agent") || "?").slice(0, 300),
          MessageStream: "outbound",
        }),
      });
      if (!r.ok) console.error("feedback email failed", r.status, (await r.text()).slice(0, 200));
    } catch (e) { console.error("feedback email failed", e instanceof Error ? e.message : e); }
  }
  return Response.json({ ok: true });
}
