// /api/telegram/setup?key=<TELEGRAM_SECRET>: pomocník pro bota Aloiz v Telegramu.
// Ukáže, ke kterému botovi patří klíč TELEGRAM_BOT_TOKEN, a jedním klepnutím zapne příjem zpráv
// (setWebhook na /api/telegram s heslem TELEGRAM_SECRET) a nastaví popis bota.
import { tg } from "@/lib/telegram";

export const dynamic = "force-dynamic";

const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function allowed(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  return !!process.env.TELEGRAM_SECRET && key === process.env.TELEGRAM_SECRET;
}

export async function POST(req: Request) {
  if (!allowed(req)) return new Response("forbidden", { status: 403 });
  const f = await req.formData();
  let msg = "";
  if (f.get("action") === "webhook") {
    const url = new URL("/api/telegram", req.url).toString();
    const r = await tg("setWebhook", { url, secret_token: process.env.TELEGRAM_SECRET, allowed_updates: ["message"], drop_pending_updates: true });
    // Krátký popis, který člověk uvidí v Telegramu před prvním Start
    await tg("setMyDescription", { description: "Ahoj, tady Aloiz. Přepošli mi zprávu ze školy, fotku, dokument nebo hlasovku a já z toho udělám události a úkoly. Nejdřív se připoj v aplikaci Aloiz: Nastavení > Připojit Telegram." });
    await tg("setMyDescription", { language_code: "en", description: "Hi, this is Aloiz. Forward me a school message, photo, document or voice message and I’ll turn it into events and tasks. First connect in the Aloiz app: Settings > Connect Telegram." });
    msg = r.ok ? "Zprávy z Telegramu teď chodí do Aloize." : "Telegram hlásí: " + (r.description || "neznámá chyba");
  }
  return page(req, msg);
}

export async function GET(req: Request) {
  if (!allowed(req)) return new Response("forbidden", { status: 403 });
  return page(req, "");
}

async function page(req: Request, msg: string) {
  const url = new URL(req.url);
  const self = url.pathname + "?key=" + encodeURIComponent(url.searchParams.get("key") || "");
  let content = "";
  if (!process.env.TELEGRAM_BOT_TOKEN) content = "<p>Chybí TELEGRAM_BOT_TOKEN ve Vercelu.</p>";
  else if (!/^[A-Za-z0-9_-]{1,256}$/.test(process.env.TELEGRAM_SECRET || "")) content = "<p>TELEGRAM_SECRET smí obsahovat jen písmena bez diakritiky, číslice, - a _.</p>";
  else {
    const me = await tg("getMe");
    const bot = me.result as { username?: string; first_name?: string } | undefined;
    if (!me.ok || !bot) content = `<p>Klíč bota nefunguje. Telegram hlásí: ${esc(me.description || "neznámá chyba")}</p>`;
    else {
      const info = (await tg("getWebhookInfo")).result as { url?: string; pending_update_count?: number; last_error_message?: string; last_error_date?: number } | undefined;
      const want = new URL("/api/telegram", req.url).toString();
      const on = info?.url === want;
      const pub = process.env.NEXT_PUBLIC_TELEGRAM_BOT || "";
      content = `<p>Bot: <b>${esc(bot.first_name)}</b> (@${esc(bot.username)})</p>
        <p>Příjem zpráv: ${on ? "<b>zapnutý</b>" : "vypnutý" + (info?.url ? " (jiná adresa: " + esc(info.url) + ")" : "")}</p>
        ${info?.last_error_message ? `<p>Poslední chyba: ${esc(info.last_error_message)}${info.last_error_date ? " (" + esc(new Date(info.last_error_date * 1000).toLocaleString("cs-CZ", { timeZone: "Europe/Prague" })) + ")" : ""}</p>` : ""}
        <p>NEXT_PUBLIC_TELEGRAM_BOT ve Vercelu: ${pub ? (pub.replace(/^@/, "") === bot.username ? "<b>v pořádku</b>" : "je tam „" + esc(pub) + "“, má tam být „" + esc(bot.username) + "“") : "chybí, má tam být „" + esc(bot.username) + "“"}</p>
        <form method="post" action="${esc(self)}"><input type="hidden" name="action" value="webhook"><button>${on ? "Nastavit znovu" : "Zapnout příjem zpráv"}</button></form>`;
    }
  }
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Telegram – Aloiz</title>
    <style>body{font:16px/1.5 system-ui,sans-serif;max-width:640px;margin:32px auto;padding:0 16px}button{font:inherit;padding:10px 16px;border-radius:10px;border:0;background:#E6215C;color:#fff}.msg{background:#fde7ee;padding:10px 14px;border-radius:10px}</style>
    <h1>Telegram</h1>${msg ? `<p class="msg">${esc(msg)}</p>` : ""}${content}`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
