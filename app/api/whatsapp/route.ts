// /api/whatsapp: webhook pro WhatsApp Business Cloud API.
// GET  = jednorázové ověření adresy z Meta (hub.challenge).
// POST = nová zpráva. Rodič se pozná podle propojeného čísla, Aloiz zprávu přečte, uloží a krátce odpoví.
import { after } from "next/server";
import type { Found, ImageInput, PdfInput } from "@/lib/extract";
import { ingest, type IngestResult, type Profile, type SourceFile } from "@/lib/ingest";
import { adminClient, emailAllowed } from "@/lib/supabase-server";
import { WA, dayLabel, langFromPhone, normLang, type Lang } from "@/lib/i18n-server";
import { downloadMedia, markRead, sendText, validSignature } from "@/lib/whatsapp";
import { MAX_AUDIO_BYTES, transcribe, transcribeOn } from "@/lib/transcribe";
import { answerQuestion, intentOf } from "@/lib/ask";
import { inScope, scopeOf } from "@/lib/family";
import { NoLojzikError, needLojzik, newMeter, spendLojzik } from "@/lib/lojzik";
import { TOO_LONG_TEXT, TooLongError, checkSize } from "@/lib/msg-limits";

export const maxDuration = 60;

const MAX_BYTES = 5_000_000; // limit Claude pro jeden obrázek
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
  const group = await gather(db, from, m);
  if (!group) return;
  try {
    const model = await needLojzik(db, profile);
    const images: ImageInput[] = [];
    const pdfs: PdfInput[] = [];
    const files: SourceFile[] = [];
    const fwd: string[] = []; // obsah přeposlaných zpráv
    const own: string[] = []; // co rodič napsal nebo namluvil sám
    const heard: string[] = [];
    let unsupported = 0;
    for (const g of group) {
      const forwarded = !!(g.context?.forwarded || g.context?.frequently_forwarded);
      const put = (t: string) => { t = t.trim(); if (t) (forwarded ? fwd : own).push(t); };
      if (g.type === "text") put(g.text?.body || "");
      else if (g.type === "audio" && g.audio) {
        // Hlasovka: přepsat na text a dál pokračovat stejně jako u textové zprávy
        if (!transcribeOn()) return sendText(from, L.voice, m.id);
        const got = await downloadMedia(g.audio.id, MAX_AUDIO_BYTES);
        if (got === "too_big") return sendText(from, L.tooBig, m.id);
        if (!got) return sendText(from, L.error, m.id);
        const scope = await scopeOf(db, profile.id);
        const { data: kids } = await inScope(db.from("children").select("name,nicks"), scope, "id");
        const hints = (kids || []).flatMap((k) => [k.name, ...String(k.nicks || "").split(",")]);
        const t = await transcribe(got.data, got.type || g.audio.mime_type || "audio/ogg", lang, hints);
        if (!t) { if (group.length === 1) return sendText(from, L.voiceEmpty, m.id); continue; }
        heard.push(t);
        put(t);
      } else if ((g.type === "image" || g.type === "document") && (g.image || g.document)) {
        const media = (g.image || g.document)!;
        const got = await downloadMedia(media.id, MAX_BYTES);
        if (got === "too_big") return sendText(from, L.tooBig, m.id);
        if (!got) return sendText(from, L.error, m.id);
        const type = got.type || media.mime_type || "";
        if (type === "application/pdf") pdfs.push({ data: got.data.toString("base64") });
        else if (/^image\/(jpeg|png|webp|gif)$/.test(type)) images.push({ media_type: type as ImageInput["media_type"], data: got.data.toString("base64") });
        else { unsupported++; continue; }
        files.push({ data: got.data, type, name: media.filename || "" });
        put(media.caption || "");
      } else unsupported++;
    }
    const echo = heard.length ? heard.map((h) => L.heard + " „" + h.slice(0, 300) + "“").join("\n") + "\n\n" : "";
    const hasMedia = images.length + pdfs.length > 0;
    let text = "", note = "";
    if (!hasMedia && !fwd.length) {
      // Jen vlastní text nebo hlasovka: dotaz dostane odpověď, jinak se text přečte jako dřív
      text = own.join("\n");
      if (!text) return unsupported ? sendText(from, L.unsupported, m.id) : undefined;
      checkSize({ text }); // i dotaz má limit délky (lib/msg-limits.ts)
      const meter = newMeter();
      if ((await intentOf(text, meter)) === "question") {
        const answer = await answerQuestion(db, profile as Profile, text, lang, model, meter);
        await spendLojzik(db, profile.id, { kind: "dotaz", label: "WhatsApp: " + text, meter });
        return sendText(from, echo + answer, m.id);
      }
    } else {
      // Přeposlaný obsah nebo soubor je zpráva, vlastní text rodiče je poznámka s předností (jako u souboru v aplikaci)
      text = fwd.join("\n\n");
      note = own.join("\n");
    }
    const kind = pdfs.length ? "pdf" : images.length ? "foto" : heard.length && !fwd.length ? "hlas" : "text";
    const about = (note || text).replace(/\s+/g, " ").slice(0, 80);
    const label = (kind === "hlas" ? L.voiceSource : L.source) + (about ? ": " + about : "");
    const r = await ingest(db, profile as Profile, { text, note, images, pdfs, files, label, kind });
    await sendText(from, echo + reply(r, lang, origin), m.id);
  } catch (e) {
    if (e instanceof NoLojzikError) return sendText(from, L.noLojzik, m.id);
    if (e instanceof TooLongError) return sendText(from, TOO_LONG_TEXT, m.id);
    console.error("whatsapp handle failed", e instanceof Error ? e.message : e);
    await sendText(from, L.error, m.id);
  }
}

/** Zprávy od jednoho rodiče, které přijdou těsně po sobě (do WAIT_MS od poslední), vrátí najednou té poslední.
 *  Ostatní dostanou null a nic nedělají. Bez tabulky wa_pending (supabase/whatsapp.sql) se čte každá zvlášť jako dřív. */
async function gather(db: ReturnType<typeof adminClient>, from: string, m: WaMessage): Promise<WaMessage[] | null> {
  const put = await db.from("wa_pending").insert({ id: m.id, phone: from, msg: m });
  if (put.error) { if (put.error.code !== "42P01" && put.error.code !== "PGRST205") console.error("wa_pending failed", put.error.message); return [m]; }
  await new Promise((r) => setTimeout(r, WAIT_MS));
  const old = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { data: rows } = await db.from("wa_pending").select("id,msg").eq("phone", from).gte("at", old).order("at").order("id");
  if (!rows?.length || rows[rows.length - 1].id !== m.id) return null; // přišlo ještě něco, vyřídí to ta pozdější zpráva
  const { data: took } = await db.from("wa_pending").delete().eq("phone", from).in("id", rows.map((r) => r.id)).select("id");
  await db.from("wa_pending").delete().lt("at", old); // zapomenuté zbytky
  const mine = new Set((took || []).map((r) => r.id));
  if (!mine.has(m.id)) return null;
  return rows.filter((r) => mine.has(r.id)).map((r) => r.msg as WaMessage);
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

function reply({ direct, review, same, updated, kids }: IngestResult, lang: Lang, origin: string) {
  const L = WA[lang];
  if (!direct.length && !review.length && !same.length && !updated.length) return L.nothing;
  const line = (i: Found) => "• " + (i.action === "cancel" ? L.cancelled + " " : "") +
    [i.title, i.date ? dayLabel(i.date, lang) : "", i.time, kids.find((k) => k.id === i.childId)?.name || ""].filter(Boolean).join(", ") +
    (i.change && i.action === "update" ? " (" + i.change + ")" : "");
  const parts: string[] = [];
  if (direct.length) parts.push(L.saved + "\n" + direct.map(line).join("\n"));
  if (updated.length) parts.push(L.updated + "\n" + updated.map(line).join("\n"));
  if (same.length) parts.push(L.same + "\n" + same.map(line).join("\n"));
  if (review.length) parts.push(L.review + "\n" + review.map(line).join("\n") + "\n" + origin);
  return parts.join("\n\n");
}
