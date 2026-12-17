// /api/telegram: webhook pro Telegram (bot Aloiz, Bot API).
// POST = nová zpráva. Rodič se pozná podle připojeného chatu (tg_chat), Aloiz zprávu přečte stejně
// jako ve WhatsAppu (lib/chat.ts), uloží a krátce odpoví. Adresu a heslo nastaví /api/telegram/setup.
import { after } from "next/server";
import type { Profile } from "@/lib/ingest";
import { gatherChat, readChat, type ChatPart } from "@/lib/chat";
import { adminClient, emailAllowed } from "@/lib/supabase-server";
import { LANG_CODES, tgPack, normLang, type Lang } from "@/lib/i18n-server";
import { download, sendText, typing, validSecret } from "@/lib/telegram";

export const maxDuration = 60;

const CODE_RE = /ALOIZ-([A-Z0-9]{6})/i;
const CODE_TTL_MS = 60 * 60 * 1000;
const WAIT_MS = 5000; // jak dlouho počkat, jestli rodič nepošle ještě něco (přeposlaná zpráva a text k ní chodí zvlášť)

type TgFile = { file_id: string; file_size?: number; mime_type?: string; file_name?: string };
type TgMessage = {
  message_id: number; date?: number;
  from?: { id: number; is_bot?: boolean; language_code?: string };
  chat: { id: number; type: string };
  text?: string; caption?: string;
  photo?: (TgFile & { width?: number })[];
  document?: TgFile; voice?: TgFile; audio?: TgFile;
  forward_origin?: unknown; forward_date?: number;
};
type TgUpdate = { update_id: number; message?: TgMessage };

export async function POST(req: Request) {
  if (!validSecret(req.headers.get("x-telegram-bot-api-secret-token"))) return new Response("forbidden", { status: 403 });
  let body: TgUpdate;
  try { body = await req.json(); } catch { return new Response("bad json", { status: 400 }); }
  const m = body.message;
  // Jen soukromé zprávy od lidí (do skupin bota nepřidáváme)
  if (!m || m.chat?.type !== "private" || m.from?.is_bot) return Response.json({ ok: true });
  const origin = new URL(req.url).origin;
  // Telegram čeká na odpověď, jinak zprávu posílá znovu. Čtení přes AI proběhne až po odpovědi.
  after(async () => { await handle(body.update_id, m, origin); });
  return Response.json({ ok: true });
}

async function handle(updateId: number, m: TgMessage, origin: string) {
  const db = adminClient();
  const chat = String(m.chat.id);
  const id = "tg:" + updateId;
  // Každou zprávu jen jednou (sdílená tabulka s WhatsAppem, proto předpona tg:)
  const seen = await db.from("wa_seen").insert({ id });
  if (seen.error) { if (seen.error.code === "23505") return; console.error("wa_seen failed", seen.error.message); }
  // Jazyk neznámého účtu podle nastavení Telegramu (cs, pt-br…), jinak angličtina
  const lc = String(m.from?.language_code || "").split("-")[0].toLowerCase();
  const guess: Lang = (LANG_CODES as readonly string[]).includes(lc) ? (lc as Lang) : "en";

  // Připojení účtu: odkaz t.me/<bot>?start=ALOIZ-XXXXXX pošle „/start ALOIZ-XXXXXX“, nebo kód napsaný ručně
  const code = (m.text || "").match(CODE_RE)?.[1]?.toUpperCase();
  if (code) return link(db, chat, code, guess);

  const { data: profile } = await db.from("profiles").select("*").eq("tg_chat", chat).maybeSingle();
  if (!profile) return sendText(chat, tgPack(guess).unknown);
  const lang = normLang(profile.lang);
  const L = tgPack(lang);
  if (/^\/start\b/.test(m.text || "")) return sendText(chat, L.linked);
  // Bez e-mailu = účet na zkoušku bez registrace: Telegram jen pro registrované
  if (!profile.email || !emailAllowed(profile.email)) return sendText(chat, L.unknown);

  await typing(chat);
  // Přeposlaná zpráva a text, který k ní rodič připíše, přijdou jako dvě zprávy. Zprávy těsně po sobě čteme spolu.
  const group = await gatherChat(db, "tg:" + chat, id, m, WAIT_MS);
  if (!group) return;
  const parts: ChatPart[] = group.flatMap((g) => {
    const forwarded = !!(g.forward_origin || g.forward_date);
    const out: ChatPart[] = [];
    if (g.text) out.push({ forwarded, kind: "text", text: g.text });
    const photo = g.photo?.length ? g.photo[g.photo.length - 1] : null; // největší velikost je poslední
    if (photo) out.push({ forwarded, kind: "file", text: g.caption, mime: "image/jpeg", name: "foto.jpg", get: (max) => download(photo.file_id, max, photo.file_size) });
    else if (g.document) {
      const d = g.document;
      out.push({ forwarded, kind: "file", text: g.caption, mime: d.mime_type, name: d.file_name, get: async (max) => fix(await download(d.file_id, max, d.file_size), d.mime_type) });
    } else if (g.voice || g.audio) {
      const a = (g.voice || g.audio)!;
      out.push({ forwarded, kind: "audio", mime: a.mime_type || "audio/ogg", get: async (max) => fix(await download(a.file_id, max, a.file_size), a.mime_type) });
      if (g.caption) out.push({ forwarded, kind: "text", text: g.caption });
    } else if (!g.text) out.push({ forwarded, kind: "other" }); // video, nálepka, poloha…
    return out;
  });
  await readChat({ db, profile: profile as Profile, parts, lang, L, origin, send: (t) => sendText(chat, t) });
}

/** Typ souboru podle Telegramu má přednost před obecným typem ze stažení. */
const fix = (got: Awaited<ReturnType<typeof download>>, mime?: string) =>
  got && got !== "too_big" && mime ? { ...got, type: mime } : got;

async function link(db: ReturnType<typeof adminClient>, chat: string, code: string, guess: Lang) {
  const { data: p } = await db.from("profiles").select("id,lang,tg_code_at").eq("tg_code", code).maybeSingle();
  const fresh = p?.tg_code_at && Date.now() - new Date(p.tg_code_at).getTime() < CODE_TTL_MS;
  if (!p || !fresh) return sendText(chat, tgPack(p ? normLang(p.lang) : guess).badCode);
  // Jeden chat Telegramu patří jen jednomu účtu Aloize
  await db.from("profiles").update({ tg_chat: null }).eq("tg_chat", chat).neq("id", p.id);
  const r = await db.from("profiles").update({ tg_chat: chat, tg_code: null, tg_code_at: null }).eq("id", p.id);
  if (r.error) { console.error("telegram link failed", r.error.message); return sendText(chat, tgPack(normLang(p.lang)).error); }
  return sendText(chat, tgPack(normLang(p.lang)).linked);
}
