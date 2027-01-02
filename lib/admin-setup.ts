// Pomocné stránky /api/*/setup jsou jen pro správce. Otevírají se ze správy (/admin): přihlášený správce dostane na hodinu
// podepsanou cookie, takže v adrese není žádný klíč a nepřihlášený se nedozví ani to, co je nastavené.
import { createHmac, timingSafeEqual } from "crypto";

const NAME = "aloiz-sprava";
const HOUR = 3600;
const sign = (until: string) => createHmac("sha256", "aloiz-setup:" + process.env.SUPABASE_SERVICE_ROLE_KEY).update(until).digest("base64url");

export function setupCookie() {
  const until = String(Math.floor(Date.now() / 1000) + HOUR);
  return `${NAME}=${until}.${sign(until)}; Path=/api; Max-Age=${HOUR}; HttpOnly; Secure; SameSite=Strict`;
}

export function setupAllowed(req: Request): boolean {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return false;
  const raw = (req.headers.get("cookie") || "").split(/;\s*/).find((c) => c.startsWith(NAME + "="))?.slice(NAME.length + 1) || "";
  const [until, mac] = raw.split(".");
  if (!until || !mac || !(Number(until) > Date.now() / 1000)) return false;
  const a = Buffer.from(mac), b = Buffer.from(sign(until));
  return a.length === b.length && timingSafeEqual(a, b);
}

export const setupDenied = () => new Response("Otevři tuhle stránku ze správy Aloize (/admin > Nastavení služeb).", {
  status: 403, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
});
