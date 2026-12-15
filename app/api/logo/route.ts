// GET /api/logo?d=philips.com: malé logo značky pro seznam účtenek. Stahuje ho server (Google favicons, záloha DuckDuckGo),
// takže prohlížeč nikomu neprozradí, co kdo kupuje; jde ven jen název domény. Odpověď se dlouho cachuje.
import { cleanDomain } from "@/lib/extract";

// WordPress bez vlastní ikonky přesměruje /favicon.ico na obecné „W“ logo. To není logo značky,
// takže ho přeskočíme a apka zkusí logo obchodu.
async function genericFavicon(d: string): Promise<boolean> {
  let url = "https://" + d + "/favicon.ico";
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(3000) });
    const loc = r.headers.get("location");
    if (r.status < 300 || r.status >= 400 || !loc) return false;
    if (/wp-includes\/images\/w-logo/i.test(loc)) return true;
    url = new URL(loc, url).toString();
  }
  return false;
}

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
      if (body.byteLength) return { body, type };
    } catch { /* další zdroj */ }
  }
  return null;
}

export async function GET(req: Request) {
  const d = cleanDomain(new URL(req.url).searchParams.get("d") || "");
  if (!d) return new Response(null, { status: 400 });
  if (await genericFavicon(d).catch(() => false)) return new Response(null, NONE);
  const icon = await fetchIcon(d);
  if (!icon) return new Response(null, NONE);
  return new Response(icon.body, { headers: { "Content-Type": icon.type, "Cache-Control": "public, max-age=2592000, immutable" } });
}
