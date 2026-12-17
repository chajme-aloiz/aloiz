// Telegram (Bot API, bot Aloiz). Běží jen na serveru.
// Proměnné: TELEGRAM_BOT_TOKEN (Secret, klíč bota od @BotFather), TELEGRAM_SECRET (Secret, vlastní heslo jen z písmen a číslic:
// Telegram ho posílá s každou zprávou, takže víme, že zpráva je opravdu od něj; slouží i jako klíč k /api/telegram/setup).
import { timingSafeEqual } from "node:crypto";
import type { Got } from "@/lib/chat";
import { chunks } from "@/lib/messenger";

const API = "https://api.telegram.org";
const token = () => process.env.TELEGRAM_BOT_TOKEN || "";
const MAX_TEXT = 4096; // Telegram víc znaků v jedné zprávě nepustí
const MAX_DOWNLOAD = 20_000_000; // Bot API stáhne soubory jen do 20 MB

/** Ověří hlavičku X-Telegram-Bot-Api-Secret-Token, kterou Telegram posílá s každou zprávou (nastaví ji /api/telegram/setup). */
export function validSecret(header: string | null) {
  const secret = process.env.TELEGRAM_SECRET || "";
  if (!secret || !header) return false;
  const a = Buffer.from(secret), b = Buffer.from(header);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Volání Bot API. Vrací { ok, result, description }. */
export async function tg(method: string, body?: Record<string, unknown>) {
  try {
    const r = await fetch(`${API}/bot${token()}/${method}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}),
    });
    return (await r.json().catch(() => ({ ok: false, description: "HTTP " + r.status }))) as { ok: boolean; result?: unknown; description?: string };
  } catch (e) {
    return { ok: false, description: e instanceof Error ? e.message : String(e) };
  }
}

/** Odpověď rodiči. Dlouhý text se rozdělí na víc zpráv. */
export async function sendText(chat: string, text: string) {
  for (const part of chunks(text, MAX_TEXT).slice(0, 4)) {
    const r = await tg("sendMessage", { chat_id: chat, text: part, link_preview_options: { is_disabled: true } });
    if (!r.ok) { console.error("telegram send failed", r.description); return; }
  }
}

/** Ukáže „píše…“, než Aloiz odpoví. */
export async function typing(chat: string) {
  await tg("sendChatAction", { chat_id: chat, action: "typing" });
}

/** Stáhne fotku, dokument nebo hlasovku podle file_id. */
export async function download(fileId: string, maxBytes: number, size?: number): Promise<Got> {
  if (size && size > Math.min(maxBytes, MAX_DOWNLOAD)) return "too_big";
  const f = await tg("getFile", { file_id: fileId });
  const path = (f.result as { file_path?: string } | undefined)?.file_path;
  if (!f.ok || !path) { console.error("telegram getFile failed", f.description); return size && size > MAX_DOWNLOAD ? "too_big" : null; }
  try {
    const r = await fetch(`${API}/file/bot${token()}/${path}`);
    if (!r.ok) { console.error("telegram media download failed", r.status); return null; }
    const data = Buffer.from(await r.arrayBuffer());
    if (data.length > maxBytes) return "too_big";
    // Telegram u souborů posílá obecný typ, správný typ doplní zpráva (mime) nebo přípona
    const type = (r.headers.get("content-type") || "").split(";")[0].trim();
    return { data, type: type === "application/octet-stream" ? byExt(path) : type };
  } catch (e) {
    console.error("telegram media download failed", e instanceof Error ? e.message : e);
    return null;
  }
}

function byExt(path: string) {
  const ext = path.split(".").pop()?.toLowerCase() || "";
  return ({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", pdf: "application/pdf", oga: "audio/ogg", ogg: "audio/ogg", mp3: "audio/mpeg", m4a: "audio/mp4" } as Record<string, string>)[ext] || "";
}
