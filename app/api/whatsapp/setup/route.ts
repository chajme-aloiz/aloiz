// /api/whatsapp/setup?key=<WHATSAPP_VERIFY_TOKEN>: pomocník pro vlastní číslo Aloizu.
// Ukáže všechna čísla, ke kterým má klíč (WHATSAPP_TOKEN) přístup, a jedním klepnutím
// číslo aktivuje (register s PINem) a napojí jeho WhatsApp účet na příjem zpráv (subscribed_apps).
export const dynamic = "force-dynamic";

const GRAPH = "https://graph.facebook.com/" + (process.env.WHATSAPP_API_VERSION || "v23.0");
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

type Phone = {
  id: string; display_phone_number?: string; verified_name?: string; name_status?: string;
  status?: string; code_verification_status?: string; platform_type?: string;
};

async function graph(path: string, init?: RequestInit) {
  const r = await fetch(GRAPH + path, {
    ...init,
    headers: { Authorization: "Bearer " + (process.env.WHATSAPP_TOKEN || ""), "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const body = await r.json().catch(() => ({}));
  return { ok: r.ok, body } as { ok: boolean; body: Record<string, unknown> & { error?: { message?: string } } };
}

/** WhatsApp účty, ke kterým má trvalý klíč přístup (z oprávnění klíče). */
async function wabaIds(): Promise<string[]> {
  const t = process.env.WHATSAPP_TOKEN || "";
  const r = await graph(`/debug_token?input_token=${encodeURIComponent(t)}`);
  const scopes = ((r.body.data as { granular_scopes?: { scope: string; target_ids?: string[] }[] })?.granular_scopes) || [];
  return [...new Set(scopes.filter((s) => s.scope.startsWith("whatsapp_business")).flatMap((s) => s.target_ids || []))];
}

function allowed(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  return !!process.env.WHATSAPP_VERIFY_TOKEN && key === process.env.WHATSAPP_VERIFY_TOKEN;
}

export async function POST(req: Request) {
  if (!allowed(req)) return new Response("forbidden", { status: 403 });
  const f = await req.formData();
  const action = String(f.get("action") || "");
  const pin = String(f.get("pin") || "").trim();
  let msg = "";
  if (action === "register") {
    const phone = String(f.get("phone") || "");
    if (!/^\d{6}$/.test(pin)) msg = "PIN musí mít přesně 6 číslic.";
    else {
      const r = await graph(`/${phone}/register`, { method: "POST", body: JSON.stringify({ messaging_product: "whatsapp", pin }) });
      msg = r.ok ? "Číslo je aktivované. PIN si uložte, Meta ho chce při přesunu nebo smazání čísla." : "Meta hlásí: " + (r.body.error?.message || "neznámá chyba");
    }
  } else if (action === "subscribe") {
    const waba = String(f.get("waba") || "");
    const r = await graph(`/${waba}/subscribed_apps`, { method: "POST" });
    msg = r.ok ? "Zprávy z tohoto účtu teď chodí do Aloizu." : "Meta hlásí: " + (r.body.error?.message || "neznámá chyba");
  }
  return page(req, msg);
}

export async function GET(req: Request) {
  if (!allowed(req)) return new Response("forbidden", { status: 403 });
  return page(req, "");
}

async function page(req: Request, msg: string) {
  const url = new URL(req.url);
  const self = url.pathname + "?key=" + encodeURIComponent(url.searchParams.get("key") || "") +
    (url.searchParams.get("waba") ? "&waba=" + encodeURIComponent(url.searchParams.get("waba")!) : "");
  const current = process.env.WHATSAPP_PHONE_ID || "";
  let content = "";
  if (!process.env.WHATSAPP_TOKEN) content = "<p>Chybí WHATSAPP_TOKEN ve Vercelu.</p>";
  else {
    // Kdyby Meta oprávnění klíče neukázala, jde ID účtu zadat ručně (?waba=… nebo WHATSAPP_WABA_ID)
    const manual = [url.searchParams.get("waba"), process.env.WHATSAPP_WABA_ID].filter((x): x is string => !!x && /^\d+$/.test(x));
    const ids = [...new Set([...manual, ...(await wabaIds())])];
    if (!ids.length) content = "<p>Klíč nemá přístup k žádnému WhatsApp účtu. V Business Settings > Systémoví uživatelé > Aloiz přiřaďte WhatsApp účet s plnou kontrolou.</p>";
    for (const waba of ids) {
      const info = await graph(`/${waba}?fields=name`);
      const nums = await graph(`/${waba}/phone_numbers?fields=id,display_phone_number,verified_name,name_status,status,code_verification_status,platform_type`);
      const subs = await graph(`/${waba}/subscribed_apps`);
      const subscribed = Array.isArray(subs.body.data) && subs.body.data.length > 0;
      const phones = (nums.body.data as Phone[]) || [];
      content += `<section><h2>${esc(info.body.name || "WhatsApp účet")} <small>ID ${esc(waba)}</small></h2>
        <p>Příjem zpráv do Aloizu: <b>${subscribed ? "zapnutý" : "vypnutý"}</b></p>
        ${subscribed ? "" : `<form method="post" action="${esc(self)}"><input type="hidden" name="action" value="subscribe"><input type="hidden" name="waba" value="${esc(waba)}"><button>Zapnout příjem zpráv</button></form>`}
        ${phones.map((p) => `<div class="num">
          <b>${esc(p.display_phone_number)}</b> ${p.id === current ? '<span class="tag">právě používá Aloiz</span>' : ""}<br>
          <small>Phone number ID: <code>${esc(p.id)}</code></small><br>
          <small>Jméno: ${esc(p.verified_name)} (${esc(p.name_status)}) · Stav: ${esc(p.status)} · Ověření: ${esc(p.code_verification_status)} · Platforma: ${esc(p.platform_type)}</small>
          ${p.platform_type === "CLOUD_API" ? "" : `<form method="post" action="${esc(self)}"><input type="hidden" name="action" value="register"><input type="hidden" name="phone" value="${esc(p.id)}">
            <label>Vymyslete PIN (6 číslic) <input name="pin" inputmode="numeric" maxlength="6" required></label><button>Aktivovat číslo</button></form>`}
        </div>`).join("") || "<p>Zatím žádné číslo.</p>"}
      </section>`;
    }
  }
  const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Aloiz: WhatsApp číslo</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:720px;margin:0 auto;padding:24px 16px 80px;background:#F6F5F1;color:#17171A}
h1{font-weight:400}h2{font-size:16px;margin:0 0 6px}h2 small{font-weight:400;color:#888;font-size:12px}section{background:#fff;border-radius:16px;padding:16px 18px;margin-top:14px}
p{margin:0 0 8px;color:#55544f;font-size:14px}.num{border-top:1px solid #eee;padding:10px 0}small{color:#55544f}
button{margin-top:8px;border:0;border-radius:16px;padding:8px 14px;background:#D41A52;color:#fff;font:inherit;font-size:14px}
input{font:inherit;padding:6px 8px;border:1px solid #ddd;border-radius:8px;width:7em;margin-left:6px}
.msg{background:#E9F3EC;border-radius:12px;padding:10px 14px}.tag{background:#E9F3EC;border-radius:8px;padding:1px 8px;font-size:12px}</style></head><body>
<h1>WhatsApp číslo Aloizu</h1>
${msg ? `<p class="msg">${esc(msg)}</p>` : ""}
<p>Číslo s platformou CLOUD_API je aktivní. Aby ho Aloiz používal, dejte jeho Phone number ID do Vercelu jako WHATSAPP_PHONE_ID a samotné číslo (jen číslice) jako NEXT_PUBLIC_WHATSAPP_NUMBER, pak Redeploy.</p>
${content}
</body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
