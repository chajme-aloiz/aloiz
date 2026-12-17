// Záloha pro sdílení, když service worker ještě neběží: jen otevře aplikaci.
// Dočasně: značka v cookie, že sdílení došlo až na server (service worker ho nezachytil), viz /sdileni-test.
export function POST(req: Request) {
  const res = new Response(null, { status: 303, headers: { Location: new URL("/?share=1", req.url).toString() } });
  res.headers.append("Set-Cookie", `aloiz-share-srv=${encodeURIComponent(new Date().toISOString())}; Path=/; Max-Age=604800; SameSite=Lax; Secure`);
  return res;
}
export function GET(req: Request) {
  return Response.redirect(new URL("/", req.url), 303);
}
