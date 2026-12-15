// GET /api/logo?d=philips.com: malé logo značky pro seznam účtenek. Stahuje ho server (Google favicons),
// takže prohlížeč nikomu neprozradí, co kdo kupuje; jde ven jen název domény. Odpověď se dlouho cachuje.
import { cleanDomain } from "@/lib/extract";

export async function GET(req: Request) {
  const d = cleanDomain(new URL(req.url).searchParams.get("d") || "");
  if (!d) return new Response(null, { status: 400 });
  try {
    const r = await fetch("https://www.google.com/s2/favicons?sz=128&domain=" + encodeURIComponent(d), { redirect: "follow" });
    const type = r.headers.get("content-type") || "";
    if (!r.ok || !type.startsWith("image/")) return new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=86400" } });
    // Neznámou doménu Google vrací jako 404 (s výchozí zeměkoulí): apka pak ukáže tašku
    const body = await r.arrayBuffer();
    return new Response(body, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=2592000, immutable" } });
  } catch {
    return new Response(null, { status: 502 });
  }
}
