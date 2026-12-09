// /api/messenger: webhook pro Facebook Messenger (stránka Aloiz, Messenger Platform).
// GET  = jednorázové ověření adresy z Meta (hub.challenge).
// POST = nová zpráva. Rodič se pozná podle připojeného účtu (PSID = číslo účtu jen pro stránku Aloiz),
// Aloiz zprávu přečte stejně jako ve WhatsAppu (lib/chat.ts), uloží a krátce odpoví.
import { after } from "next/server";
import type { Profile } from "@/lib/ingest";
import { gatherChat, readChat, type ChatPart } from "@/lib/chat";
import { adminClient, emailAllowed } from "@/lib/supabase-server";
import { msPack, normLang } from "@/lib/i18n-server";
import { download, fileName, sendText, typing, validSignature } from "@/lib/messenger";

export const maxDuration = 60;

const CODE_RE = /ALOIZ-([A-Z0-9]{6})/i;
const CODE_TTL_MS = 60 * 60 * 1000;
const WAIT_MS = 5000; // jak dlouho počkat, jestli rodič nepošle ještě něco (přeposlaná zpráva a text k ní chodí zvlášť)

type FbAttachment = { type?: string; payload?: { url?: string; title?: string } | null };
type FbEvent = {
  sender?: { id?: string }; recipient?: { id?: string }; timestamp?: number;
  message?: { mid?: string; text?: string; is_echo?: boolean; attachments?: FbAttachment[] };
  postback?: { payload?: string; referral?: { ref?: string } };
  referral?: { ref?: string };
};
type FbPayload = { object?: string; entry?: { messaging?: FbEvent[] }[] };

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const ok = q.get("hub.mode") === "subscribe" && !!process.env.MESSENGER_VERIFY_TOKEN && q.get("hub.verify_token") === process.env.MESSENGER_VERIFY_TOKEN;
  return ok ? new Response(q.get("hub.challenge") || "", { status: 200 }) : new Response("forbidden", { status: 403 });
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-hub-signature-256"))) return new Response("forbidden", { status: 403 });
  let body: FbPayload;
  try { body = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }
  if (body.object !== "page") return Response.json({ ok: true });
  // Jen zprávy od lidí (ne kopie vlastních odpovědí Aloizu) a odkazy s kódem
  const events = (body.entry || []).flatMap((e) => e.messaging || [])
    .filter((ev) => ev.sender?.id && ((ev.message && !ev.message.is_echo) || ev.postback || ev.referral));
  const origin = new URL(req.url).origin;
  // Meta chce odpověď do 20 s, jinak zprávu posílá znovu. Čtení přes AI proběhne až po odpovědi.
  if (events.length) after(async () => { await Promise.all(events.map((ev) => handle(ev, origin))); });
  return Response.json({ ok: true });
}

async function handle(ev: FbEvent, origin: string) {
  const db = adminClient();
  const psid = String(ev.sender!.id);
  const mid = ev.message?.mid || "ref:" + psid + ":" + (ev.timestamp || Date.now());
  const id = "fb:" + mid;
  // Každou zprávu jen jednou (sdílená tabulka s WhatsAppem, proto předpona fb:)
  const seen = await db.from("wa_seen").insert({ id });
  if (seen.error) { if (seen.error.code === "23505") return; console.error("wa_seen failed", seen.error.message); }

  // Připojení účtu: kód z aplikace ve zprávě, nebo v odkazu m.me/…?ref=ALOIZ-XXXXXX
  const ref = ev.referral?.ref || ev.postback?.referral?.ref || "";
  const code = (ev.message?.text || ref).match(CODE_RE)?.[1]?.toUpperCase();
  if (code) return link(db, psid, code);
  if (!ev.message) return; // tlačítko bez kódu

  const { data: profile } = await db.from("profiles").select("*").eq("fb_psid", psid).maybeSingle();
  if (!profile) return sendText(psid, both("unknown"));
  const lang = normLang(profile.lang);
  const L = msPack(lang);
  // Bez e-mailu = účet na zkoušku bez registrace: Messenger jen pro registrované
  if (!profile.email || !emailAllowed(profile.email)) return sendText(psid, L.unknown);

  await typing(psid);
  // Přeposlaná zpráva a text, který k ní rodič připíše, přijdou jako dvě zprávy. Zprávy těsně po sobě čteme spolu.
  const group = await gatherChat(db, "fb:" + psid, id, ev, WAIT_MS);
  if (!group) return;
  // Messenger neříká, co je přeposlané, takže vše bereme jako zprávu rodiče; soubor je zpráva, text k němu poznámka
  const parts: ChatPart[] = group.flatMap((g) => {
    const out: ChatPart[] = [];
    if (g.message?.text) out.push({ forwarded: false, kind: "text", text: g.message.text });
    for (const a of g.message?.attachments || []) {
      const url = a.payload?.url;
      if (!url) { out.push({ forwarded: false, kind: "other" }); continue; }
      if (a.type === "audio") out.push({ forwarded: false, kind: "audio", mime: "audio/mp4", get: (max) => download(url, max) });
      else if (a.type === "image" || a.type === "file") out.push({ forwarded: false, kind: "file", name: fileName(url), get: (max) => download(url, max) });
      else out.push({ forwarded: false, kind: "other" }); // video, nálepka, odkaz na příspěvek…
    }
    return out;
  });
  await readChat({ db, profile: profile as Profile, parts, lang, L, origin, send: (t) => sendText(psid, t) });
}

/** Neznámý účet: jazyk neznáme, proto česky i anglicky */
const both = (k: "unknown" | "badCode") => msPack("cs")[k] + "\n\n" + msPack("en")[k];

async function link(db: ReturnType<typeof adminClient>, psid: string, code: string) {
  const { data: p } = await db.from("profiles").select("id,lang,fb_code_at").eq("fb_code", code).maybeSingle();
  const fresh = p?.fb_code_at && Date.now() - new Date(p.fb_code_at).getTime() < CODE_TTL_MS;
  if (!p || !fresh) return sendText(psid, p ? msPack(normLang(p.lang)).badCode : both("badCode"));
  // Jeden účet Messengeru patří jen jednomu účtu Aloizu
  await db.from("profiles").update({ fb_psid: null }).eq("fb_psid", psid).neq("id", p.id);
  const r = await db.from("profiles").update({ fb_psid: psid, fb_code: null, fb_code_at: null }).eq("id", p.id);
  if (r.error) { console.error("messenger link failed", r.error.message); return sendText(psid, msPack(normLang(p.lang)).error); }
  return sendText(psid, msPack(normLang(p.lang)).linked);
}
