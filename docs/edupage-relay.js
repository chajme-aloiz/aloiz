// Aloiz: prostředník pro EduPage (Cloudflare Worker, zdarma).
// EduPage nepřijímá spojení ze serverů Vercelu, proto Aloiz posílá požadavky na EduPage přes tento Worker.
// Přepošle jen požadavky na https://*.edupage.org a jen když přijde se správným tajným klíčem.
// Nic neukládá ani nezapisuje do logu (hesla a cookies jen projdou).
// Nastavení: Worker > Settings > Variables and Secrets > Add > typ Secret, název RELAY_SECRET,
// hodnota stejná jako EDUPAGE_RELAY_SECRET ve Vercelu.
export default {
  async fetch(request, env) {
    if (request.method !== "POST") return new Response("Aloiz relay", { status: 200 });
    if (!env.RELAY_SECRET || request.headers.get("X-Aloiz-Relay") !== env.RELAY_SECRET) return new Response("forbidden", { status: 403 });
    let job;
    try { job = await request.json(); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }
    let u;
    try { u = new URL(job.url); } catch { return Response.json({ error: "bad url" }, { status: 400 }); }
    if (u.protocol !== "https:" || u.port || !(u.hostname === "edupage.org" || u.hostname.endsWith(".edupage.org")))
      return Response.json({ error: "only edupage.org" }, { status: 400 });
    const method = ["GET", "POST", "HEAD"].includes(job.method) ? job.method : "GET";
    const headers = new Headers();
    for (const [k, v] of Object.entries(job.headers || {})) if (typeof v === "string" && !/^(host|content-length|connection)$/i.test(k)) headers.set(k, v);
    try {
      const r = await fetch(u.toString(), { method, headers, body: method === "POST" ? job.body || "" : undefined, redirect: "manual" });
      const out = [];
      for (const [k, v] of r.headers) if (k.toLowerCase() !== "set-cookie") out.push([k, v]);
      for (const c of r.headers.getSetCookie ? r.headers.getSetCookie() : []) out.push(["set-cookie", c]);
      const body = method === "HEAD" ? "" : await r.text();
      return Response.json({ status: r.status, headers: out, body });
    } catch (e) {
      return Response.json({ error: String((e && e.message) || e).slice(0, 200) }, { status: 502 });
    }
  },
};
