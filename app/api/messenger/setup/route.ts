// /api/messenger/setup?key=<MESSENGER_VERIFY_TOKEN>: pomocník pro stránku Aloiz na Facebooku.
// Ukáže, ke které stránce patří klíč MESSENGER_PAGE_TOKEN, a jedním klepnutím zapne příjem zpráv
// (subscribed_apps) a uvítací tlačítko Začít (aby šlo připojit účet i odkazem s kódem).
import { GRAPH } from "@/lib/messenger";

export const dynamic = "force-dynamic";

const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const FIELDS = "messages,messaging_postbacks,messaging_referrals";

async function graph(path: string, init?: RequestInit) {
  const sep = path.includes("?") ? "&" : "?";
  const r = await fetch(GRAPH + path + sep + "access_token=" + encodeURIComponent(process.env.MESSENGER_PAGE_TOKEN || ""), {
    ...init, headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const body = await r.json().catch(() => ({}));
  return { ok: r.ok, body } as { ok: boolean; body: Record<string, unknown> & { error?: { message?: string } } };
}

function allowed(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  return !!process.env.MESSENGER_VERIFY_TOKEN && key === process.env.MESSENGER_VERIFY_TOKEN;
}

export async function POST(req: Request) {
  if (!allowed(req)) return new Response("forbidden", { status: 403 });
  const action = String((await req.formData()).get("action") || "");
  let msg = "";
  if (action === "subscribe") {
    const r = await graph(`/me/subscribed_apps?subscribed_fields=${FIELDS}`, { method: "POST" });
    msg = r.ok ? "Zprávy ze stránky teď chodí do Aloizu." : "Meta hlásí: " + (r.body.error?.message || "neznámá chyba");
  } else if (action === "profile") {
    const r = await graph(`/me/messenger_profile`, { method: "POST", body: JSON.stringify({
      get_started: { payload: "start" },
      greeting: [{ locale: "default", text: "Ahoj, tady Aloiz. Přepošli mi zprávu ze školy, fotku nebo hlasovku a já z toho udělám události a úkoly. Nejdřív se připoj v aplikaci: Nastavení > Messenger." }],
    }) });
    msg = r.ok ? "Tlačítko Začít a uvítání jsou nastavené." : "Meta hlásí: " + (r.body.error?.message || "neznámá chyba");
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
  if (!process.env.MESSENGER_PAGE_TOKEN) content = "<p>Chybí MESSENGER_PAGE_TOKEN ve Vercelu.</p>";
  else {
    const me = await graph(`/me?fields=id,name,username`);
    if (!me.ok) content = `<p>Klíč nefunguje. Meta hlásí: ${esc(me.body.error?.message || "neznámá chyba")}</p>`;
    else {
      const subs = await graph(`/me/subscribed_apps`);
      const apps = (subs.body.data as { subscribed_fields?: string[] }[]) || [];
      const on = apps.some((a) => (a.subscribed_fields || []).includes("messages"));
      const prof = await graph(`/me/messenger_profile?fields=get_started`);
      const started = Array.isArray(prof.body.data) && prof.body.data.length > 0;
      const dbg = await graph(`/debug_token?input_token=${encodeURIComponent(process.env.MESSENGER_PAGE_TOKEN || "")}`);
      const exp = Number((dbg.body.data as { expires_at?: number })?.expires_at ?? -1);
      const expText = exp === 0 ? "nikdy nevyprší" : exp > 0 ? "vyprší " + new Date(exp * 1000).toLocaleString("cs-CZ", { timeZone: "Europe/Prague" }) + " – vygenerujte trvalý klíč" : "nepodařilo se zjistit";
      const handle = String(me.body.username || me.body.id || "");
      const env = process.env.NEXT_PUBLIC_MESSENGER_PAGE || "";
      content = `<section><h2>${esc(me.body.name)} <small>ID ${esc(me.body.id)}</small></h2>
        <p>Adresa stránky pro Aloiz: <code>${esc(handle)}</code> ${env === handle ? '<span class="tag">nastaveno ve Vercelu</span>' : "→ dejte ji do Vercelu jako NEXT_PUBLIC_MESSENGER_PAGE a Redeploy"}</p>
        <p>Klíč stránky: <b>${esc(expText)}</b></p>
        <p>Příjem zpráv do Aloizu: <b>${on ? "zapnutý" : "vypnutý"}</b></p>
        ${on ? "" : `<form method="post" action="${esc(self)}"><input type="hidden" name="action" value="subscribe"><button>Zapnout příjem zpráv</button></form>`}
        <p>Tlačítko Začít a uvítání: <b>${started ? "nastavené" : "chybí"}</b></p>
        ${started ? "" : `<form method="post" action="${esc(self)}"><input type="hidden" name="action" value="profile"><button>Nastavit tlačítko Začít</button></form>`}
      </section>`;
    }
  }
  const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Aloiz: Messenger</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:720px;margin:0 auto;padding:24px 16px 80px;background:#F6F5F1;color:#17171A}
h1{font-weight:400}h2{font-size:16px;margin:0 0 6px}h2 small{font-weight:400;color:#888;font-size:12px}section{background:#fff;border-radius:16px;padding:16px 18px;margin-top:14px}
p{margin:0 0 8px;color:#55544f;font-size:14px}
button{margin:0 0 12px;border:0;border-radius:16px;padding:8px 14px;background:#D41A52;color:#fff;font:inherit;font-size:14px}
.msg{background:#E9F3EC;border-radius:12px;padding:10px 14px}.tag{background:#E9F3EC;border-radius:8px;padding:1px 8px;font-size:12px}</style></head><body>
<h1>Messenger stránka Aloizu</h1>
${msg ? `<p class="msg">${esc(msg)}</p>` : ""}
${content}
</body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
