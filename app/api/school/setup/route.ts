// GET /api/school/setup (jen pro správce, otevírá se z /admin): jednorázový pomocník pro napojení školních systémů.
// Pokaždé vyrobí NOVÝ náhodný klíč (nastavený klíč nikdy neukazuje), takže je bezpečné ho otevřít.
import { randomBytes } from "crypto";
import { setupAllowed, setupDenied } from "@/lib/admin-setup";
import { secretConfigured } from "@/lib/secret-box";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  if (!setupAllowed(req)) return setupDenied();
  const secret = randomBytes(32).toString("base64url");
  const relay = randomBytes(24).toString("base64url");
  const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Aloiz: napojení školních systémů</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:720px;margin:0 auto;padding:24px 16px 80px;background:#F6F5F1;color:#17171A}
h1{font-weight:400}h2{font-size:15px;margin:0 0 4px}section{background:#fff;border-radius:16px;padding:16px 18px;margin-top:14px}
p{margin:0 0 8px;color:#55544f;font-size:14px}textarea{width:100%;box-sizing:border-box;font:13px ui-monospace,monospace;border:1px solid #E4E2DC;border-radius:8px;padding:8px}
button{margin-top:8px;border:0;border-radius:16px;padding:8px 14px;background:#D41A52;color:#fff;font:inherit;font-size:14px}
.ok{background:#E9F3EC;border-radius:12px;padding:10px 14px}.warn{background:#FBEDEF;border-radius:12px;padding:10px 14px}</style></head><body>
<h1>Napojení školních systémů</h1>
${secretConfigured()
  ? '<p class="ok">Klíč SCHOOL_SECRET už je nastavený a napojení funguje. Neměňte ho: všechna propojení s Bakaláři by se musela přihlásit znovu.</p>'
  : '<p>Tímto klíčem Aloiz šifruje přístupy ke školním účtům. Je tajný a vznikl právě teď jen pro vás. Neposílejte ho nikomu.</p>'}
<section><h2>SCHOOL_SECRET</h2><p>Vercel &gt; Settings &gt; Environment Variables &gt; Add. Name: SCHOOL_SECRET, typ Secret. Potom Deployments &gt; ⋯ &gt; Redeploy.</p>
<textarea readonly rows="2" onclick="this.select()">${secret}</textarea>
<button onclick="navigator.clipboard.writeText(this.previousElementSibling.value);this.textContent='Zkopírováno'">Zkopírovat</button></section>
<section><h2>EDUPAGE_RELAY_SECRET (jen pro EduPage)</h2><p>Stejnou hodnotu vlož do Cloudflare (Worker &gt; Settings &gt; Variables and Secrets, název RELAY_SECRET, typ Secret) i do Vercelu (název EDUPAGE_RELAY_SECRET, typ Secret). Po obnovení stránky vznikne jiná, proto ji vlož na obě místa najednou.</p>
<textarea readonly rows="2" onclick="this.select()">${relay}</textarea>
<button onclick="navigator.clipboard.writeText(this.previousElementSibling.value);this.textContent='Zkopírováno'">Zkopírovat</button></section>
</body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
