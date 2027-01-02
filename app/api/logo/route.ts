// GET /api/logo?d=philips.com: malé logo značky pro seznam účtenek. Stahuje ho server (Google favicons, záloha DuckDuckGo),
// takže prohlížeč nikomu neprozradí, co kdo kupuje; jde ven jen název domény. Odpověď se dlouho cachuje.
import { cleanDomain } from "@/lib/extract";

// Obecná ikonka místo loga značky: WordPress bez vlastní ikonky přesměruje /favicon.ico na „W“ logo,
// zaparkovaná / prodávaná doména (např. delta.cz → regbu.com) přesměruje na úvod cizího webu.
// Pak logo přeskočíme a apka zkusí logo obchodu.
async function genericFavicon(d: string): Promise<boolean> {
  let url = "https://" + d + "/favicon.ico";
  const own = d.replace(/^www\./, "");
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(3000) });
    const loc = r.headers.get("location");
    if (r.status < 300 || r.status >= 400 || !loc) return false;
    if (/wp-includes\/images\/w-logo/i.test(loc)) return true;
    const next = new URL(loc, url);
    const host = next.hostname.replace(/^www\./, "");
    // Cizí adresu z přesměrování server nikdy neotevírá: obrázek jinde (CDN) je v pořádku, jiná stránka = zaparkovaná doména
    if (host !== own && !host.endsWith("." + own)) return !/\.(ico|png|svg|jpe?g|gif|webp)$/i.test(next.pathname);
    if (next.protocol !== "https:" || next.port) return false;
    url = next.toString();
  }
  return false;
}

// Šířka obrázku z hlavičky (PNG, ICO = největší ikona v souboru); jiné formáty neznáme → null
function iconWidth(b: ArrayBuffer): number | null {
  const u = new Uint8Array(b);
  if (u.length > 24 && u[0] === 0x89 && u[1] === 0x50) return (u[16] << 24) | (u[17] << 16) | (u[18] << 8) | u[19];
  if (u.length > 6 && u[0] === 0 && u[1] === 0 && u[2] === 1 && u[3] === 0) {
    const n = u[4] | (u[5] << 8); let w = 0;
    for (let k = 0; k < n && 6 + k * 16 < u.length; k++) w = Math.max(w, u[6 + k * 16] || 256);
    return w;
  }
  return null;
}
// Menší ikonka (16 px) je v seznamu rozmazaná; radši se ukáže logo obchodu nebo taška
const MIN_WIDTH = 32;

const NONE = { status: 404, headers: { "Cache-Control": "public, max-age=86400" } };

// Zdroje loga po řadě: Google favicons, pak DuckDuckGo. Některé velké obchody (např. sinsay.com) Googlu
// ikonku nevydají kvůli ochraně proti robotům; neznámou doménu služby vrací jako 404 → zkusí se další.
const SOURCES = [
  (d: string) => "https://www.google.com/s2/favicons?sz=128&domain=" + encodeURIComponent(d),
  (d: string) => "https://www.google.com/s2/favicons?sz=128&domain=" + encodeURIComponent("www." + d),
  (d: string) => "https://icons.duckduckgo.com/ip3/" + encodeURIComponent(d) + ".ico",
];

async function fetchIcon(d: string): Promise<{ body: ArrayBuffer; type: string } | null> {
  for (const [k, src] of SOURCES.entries()) {
    if (k === 1 && d.startsWith("www.")) continue;
    try {
      const r = await fetch(src(d), { redirect: "follow", signal: AbortSignal.timeout(4000) });
      const type = r.headers.get("content-type") || "";
      if (!r.ok || !type.startsWith("image/")) continue;
      const body = await r.arrayBuffer();
      const w = iconWidth(body);
      if (body.byteLength && (w === null || w >= MIN_WIDTH)) return { body, type };
    } catch { /* další zdroj */ }
  }
  return null;
}

export async function GET(req: Request) {
  // Jen pro apku: obrázek si nemůže poslat přihlášení, prohlížeč ale řekne, že o něj žádá cizí stránka nebo že ho někdo otevřel přímo
  // (starší iPhony to neposílají, tam rozhodne adresa stránky, ze které žádost přišla)
  const site = req.headers.get("sec-fetch-site"), from = req.headers.get("referer") || "";
  if (site ? site !== "same-origin" : !from.startsWith(new URL(req.url).origin + "/")) return new Response(null, { status: 403 });
  const d = cleanDomain(new URL(req.url).searchParams.get("d") || "");
  if (!d) return new Response(null, { status: 400 });
  if (await genericFavicon(d).catch(() => false)) return new Response(null, NONE);
  const icon = await fetchIcon(d);
  if (!icon) return new Response(null, NONE);
  return new Response(icon.body, { headers: { "Content-Type": icon.type, "Cache-Control": "public, max-age=2592000, immutable" } });
}
