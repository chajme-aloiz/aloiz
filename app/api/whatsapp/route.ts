// /api/whatsapp: webhook pro WhatsApp Business Cloud API.
// GET  = jednorázové ověření adresy z Meta (hub.challenge).
// POST = nová zpráva. Rodič se pozná podle propojeného čísla, Aloiz zprávu přečte, uloží a krátce odpoví.
import { after } from "next/server";
import type { Profile } from "@/lib/ingest";
import { gatherChat, readChat, type ChatPart } from "@/lib/chat";
import { adminClient, emailAllowed } from "@/lib/supabase-server";
import { WA, langFromPhone, normLang } from "@/lib/i18n-server";
import { downloadMedia, markRead, sendText, validSignature } from "@/lib/whatsapp";

export const maxDuration = 60;

const CODE_RE = /ALOIZ-([A-Z0-9]{6})/i;
const CODE_TTL_MS = 60 * 60 * 1000;
const WAIT_MS = 5000; // jak dlouho počkat, jestli rodič nepošle ještě něco (např. text k přeposlané zprávě)

type WaMedia = { id: string; mime_type?: string; caption?: string; filename?: string };
type WaMessage = {
  from: string; id: string; type: string;
  context?: { forwarded?: boolean; frequently_forwarded?: boolean };
  text?: { body?: string }; image?: WaMedia; document?: WaMedia; audio?: WaMedia; video?: WaMedia;
};
type WaStatus = { id?: string; status?: string; errors?: { code?: number; title?: string; message?: string; error_data?: { details?: string } }[] };
type WaPayload = { entry?: { changes?: { value?: { messages?: WaMessage[]; statuses?: WaStatus[] } }[] }[] };

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const ok = q.get("hub.mode") === "subscribe" && !!process.env.WHATSAPP_VERIFY_TOKEN && q.get("hub.verify_token") === process.env.WHATSAPP_VERIFY_TOKEN;
  return ok ? new Response(q.get("hub.challenge") || "", { status: 200 }) : new Response("forbidden", { status: 403 });
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-hub-signature-256"))) return new Response("forbidden", { status: 403 });
  let body: WaPayload;
  try { body = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }

  const messages = (body.entry || []).flatMap((e) => (e.changes || []).flatMap((c) => c.value?.messages || []));
  // Odpověď Aloizu může Meta odmítnout až dodatečně (např. chybí platební metoda) – zapsat do logu, ať je vidět proč
  for (const st of (body.entry || []).flatMap((e) => (e.changes || []).flatMap((c) => c.value?.statuses || []))) {
    if (st.status === "failed") console.error("whatsapp delivery failed", JSON.stringify(st.errors || []).slice(0, 500));
  }
  const origin = new URL(req.url).origin;
  // Meta chce odpověď hned, jinak zprávu posílá znovu. Čtení přes AI proběhne až po odpovědi.
  // Zprávy zpracujeme souběžně, ať se přeposlaná zpráva a připsaný text najdou, i když přijdou v jednom požadavku.
  if (messages.length) after(async () => { await Promise.all(messages.map((m) => handle(m, origin))); });
  return Response.json({ ok: true });
}

async function handle(m: WaMessage, origin: string) {
  const db = adminClient();
  // Každou zprávu jen jednou
  const seen = await db.from("wa_seen").insert({ id: m.id });
  if (seen.error) { if (seen.error.code === "23505") return; console.error("wa_seen failed", seen.error.message); }

  const from = String(m.from || "").replace(/\D/g, "");

  // Propojení čísla s účtem: zpráva s kódem z aplikace
  const code = (m.text?.body || "").match(CODE_RE)?.[1]?.toUpperCase();
  if (code) return link(db, from, code, m.id);

  const { data: profile } = await db.from("profiles").select("*").eq("wa_phone", from).maybeSingle();
  if (!profile) return sendText(from, WA[langFromPhone(from)].unknown, m.id);
  const lang = normLang(profile.lang);
  const L = WA[lang];
  // Bez e-mailu = účet na zkoušku bez registrace: WhatsApp jen pro registrované
  if (!profile.email || !emailAllowed(profile.email)) return sendText(from, L.unknown, m.id);

  await markRead(m.id);
  // Přeposlaná zpráva a text, který k ní rodič připíše, přijdou jako dvě zprávy. Zprávy těsně po sobě čteme spolu.
  const group = await gatherChat(db, from, m.id, m, WAIT_MS);
  if (!group) return;
  const parts: ChatPart[] = group.map((g) => {
    const forwarded = !!(g.context?.forwarded || g.context?.frequently_forwarded);
    if (g.type === "text") return { forwarded, kind: "text", text: g.text?.body || "" };
    if (g.type === "audio" && g.audio) { const a = g.audio; return { forwarded, kind: "audio", mime: a.mime_type, get: (max) => downloadMedia(a.id, max) }; }
    const media = g.type === "image" ? g.image : g.type === "document" ? g.document : undefined;
    if (media) return { forwarded, kind: "file", mime: media.mime_type, name: media.filename || "", text: media.caption || "", get: (max) => downloadMedia(media.id, max) };
    return { forwarded, kind: "other" };
  });
  await readChat({ db, profile: profile as Profile, parts, lang, L, origin, send: (t) => sendText(from, t, m.id) });
}

async function link(db: ReturnType<typeof adminClient>, from: string, code: string, msgId: string) {
  const { data: p } = await db.from("profiles").select("id,lang,wa_code_at").eq("wa_code", code).maybeSingle();
  const fresh = p?.wa_code_at && Date.now() - new Date(p.wa_code_at).getTime() < CODE_TTL_MS;
  if (!p || !fresh) return sendText(from, WA[langFromPhone(from)].badCode, msgId);
  // Jedno číslo patří jen jednomu účtu
  await db.from("profiles").update({ wa_phone: null }).eq("wa_phone", from).neq("id", p.id);
  const r = await db.from("profiles").update({ wa_phone: from, wa_code: null, wa_code_at: null }).eq("id", p.id);
  if (r.error) { console.error("whatsapp link failed", r.error.message); return sendText(from, WA[normLang(p.lang)].error, msgId); }
  return sendText(from, WA[normLang(p.lang)].linked, msgId);
}
