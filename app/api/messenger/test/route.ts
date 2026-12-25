// POST /api/messenger/test: přihlášený rodič si z aplikace pošle zkušební zprávu do svého Messengeru.
// Messenger ji pustí jen do 24 hodin od poslední zprávy rodiče stránce Aloiz (standardní okno).
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { normLang } from "@/lib/i18n-server";
import { sendText } from "@/lib/messenger";

const TEXT = {
  cs: "Zkušební zpráva z aplikace Aloiz: Messenger je připojený a funguje. Přepošli mi zprávu ze školy, fotku nebo hlasovku a já ji zapíšu do kalendáře.",
  en: "Test message from the Aloiz app: Messenger is connected and working. Forward me a message from school, a photo or a voice message and I will add it to your calendar.",
};

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  const { data: p } = await adminClient().from("profiles").select("fb_psid,lang").eq("id", user.id).maybeSingle();
  if (!p?.fb_psid) return Response.json({ error: "not_linked" }, { status: 400 });
  const ok = await sendText(p.fb_psid, normLang(p.lang) === "cs" ? TEXT.cs : TEXT.en);
  return ok ? Response.json({ ok: true }) : Response.json({ error: "send_failed" }, { status: 502 });
}
