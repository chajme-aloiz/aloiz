// Aloiz: service worker pro upozornění (ranní souhrn, připomínky) a pro chod bez signálu.
// Bez signálu: stránka a skripty aplikace se berou z paměti telefonu, data si aplikace drží sama.
const SHELL = "aloiz-shell-v1";   // stránka, ikony
const STATIC = "aloiz-static-v1"; // skripty a styly z /_next/static (mají v názvu otisk, nemění se)
const FONTS = "aloiz-fonts-v1";   // písma Google
const KEEP = [SHELL, STATIC, FONTS, "aloiz-share", "aloiz-share-log"];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await Promise.all(["/", "/icon.svg", "/icon-512.png", "/manifest.webmanifest"].map((u) => c.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("aloiz-") && !KEEP.includes(k)) await caches.delete(k);
  if (self.registration.getNotifications) {
    for (const n of await self.registration.getNotifications().catch(() => [])) {
      if (["news", "share"].includes(n.tag) || (typeof n.tag === "string" && n.tag.startsWith("assign-"))) n.close();
    }
  }
  await self.clients.claim();
})()));

// Starší soubory po nových verzích aplikace postupně ubírat
async function trim(name, max) {
  const c = await caches.open(name); const keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}
// Nejdřív síť (s časovým limitem), při výpadku uložená verze
async function networkFirst(req, key) {
  const c = await caches.open(SHELL);
  try {
    const res = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 5000))]);
    if (res.ok && res.type === "basic") c.put(key, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    return (await c.match(key)) || (await c.match("/")) || Response.error();
  }
}
async function cacheFirst(name, req) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === "opaque") { c.put(req, res.clone()).catch(() => {}); trim(name, 160).catch(() => {}); }
  return res;
}
async function staleWhileRevalidate(name, req) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  const fresh = fetch(req).then((res) => { if (res.ok || res.type === "opaque") c.put(req, res.clone()).catch(() => {}); return res; });
  if (hit) { fresh.catch(() => {}); return hit; }
  return fresh;
}

// Aplikace pošle seznam skriptů a písem, které načetla dřív, než service worker převzal řízení
self.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.type !== "precache" || !Array.isArray(d.urls)) return;
  e.waitUntil((async () => {
    for (const u of d.urls.slice(0, 200)) {
      try {
        const url = new URL(u);
        const own = url.origin === self.location.origin && url.pathname.startsWith("/_next/static/");
        const font = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
        if (!own && !font) continue;
        const c = await caches.open(own ? STATIC : FONTS);
        if (await c.match(u)) continue;
        const res = await fetch(u, font ? { mode: "no-cors" } : undefined);
        if (res.ok || res.type === "opaque") await c.put(u, res);
      } catch (err) { /* nevadí */ }
    }
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/share")) return; // data a sdílení jen ze sítě
    if (req.mode === "navigate") { e.respondWith(networkFirst(req, url.pathname === "/" ? "/" : url.pathname)); return; }
    if (url.pathname.startsWith("/_next/static/")) { e.respondWith(cacheFirst(STATIC, req)); return; }
    if (/\.(png|svg|ico|webmanifest)$/.test(url.pathname) || url.pathname === "/manifest.webmanifest") { e.respondWith(staleWhileRevalidate(SHELL, req)); return; }
    return;
  }
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") e.respondWith(staleWhileRevalidate(FONTS, req));
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(notify(d));
});

async function notify(d) {
  // Nové záznamy se zobrazují v souhrnu po otevření aplikace, ne jako Web Push.
  if (d.tag === "news" || d.tag === "share" || (typeof d.tag === "string" && d.tag.startsWith("assign-"))) return;
  // Nepovedené čtení po sdílení: otevřená aplikace to ukáže sama
  if (d.tag === "share-fail") {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (open.some((c) => c.visibilityState === "visible" && c.url.startsWith(self.location.origin))) return;
  }
  return self.registration.showNotification(d.title || "Aloiz", {
    body: d.body || "",
    tag: d.tag || undefined,
    // Se stejnou značkou (např. další zkouška) by Windows a Mac novou zprávu jen tiše vyměnily v centru oznámení
    renotify: !!d.tag,
    // Na Androidu bez velké ikonky vpravo (nadpis se vejde na řádek); vlevo zůstává jednobarevná badge
    ...(/Android/i.test(self.navigator.userAgent) ? {} : { icon: "/icon-512.png" }),
    badge: "/badge.png",
    // Hotovo a Odložit. iPhone tlačítka neumí, tam nabídku otevře klepnutí na upozornění.
    ...(d.act ? { actions: [...(d.act.done ? [{ action: "done", title: d.act.done }] : []), { action: "snooze", title: d.act.snooze }] } : {}),
    data: { url: d.url || "/", push: d.act ? d : undefined },
  });
}

// Hotovo přímo v upozornění: odškrtne úkol bez otevření aplikace
async function markDone(d) {
  try {
    const r = await fetch("/api/push/act", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ done: d.act.token }) });
    if (!r.ok) throw new Error("http " + r.status);
  } catch (err) {
    // Bez signálu nebo chyba: upozornění vrátit, ať úkol nezapadne
    const fail = d.act.fail || "";
    return notify({ ...d, body: fail && !d.body.endsWith(fail) ? d.body + "\n" + fail : d.body });
  }
  for (const c of await self.clients.matchAll({ type: "window", includeUncontrolled: true })) c.postMessage({ type: "aloiz-refresh" });
}

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  if (e.action === "done") { e.waitUntil(markDone(e.notification.data.push)); return; }
  // Odložit i klepnutí na upozornění otevře aplikaci na adrese url
  const url = new URL((e.notification.data && e.notification.data.url) || "/", self.location.origin).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (!c.url.startsWith(self.location.origin)) continue;
      await c.focus();
      // Např. večerní „Co zabalit“ otevře rovnou seznam (/?zabalit=1)
      // Nedělní přehled otevře okno s týdnem (/?tyden=…); běžící apka ho otevře bez nového načtení
      if (url !== new URL("/", self.location.origin).href) {
        if (new URL(c.url).pathname === "/") { try { c.postMessage({ type: "aloiz-open", url }); } catch {} }
        else if ("navigate" in c) { try { await c.navigate(url); } catch {} }
      }
      return;
    }
    await self.clients.openWindow(url);
  })());
});

// Sdílení do Aloize z jiných aplikací (Android, Aloiz přidaný na plochu).
// Soubory a text se uloží do cache a aplikace si je po otevření vyzvedne (/?share=1).
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "POST" || url.origin !== self.location.origin || url.pathname !== "/share") return;
  e.respondWith((async () => {
    const log = { at: new Date().toISOString(), step: "sw-post", files: [], text: 0 };
    try {
      const fd = await e.request.formData();
      log.step = "sw-form";
      for (const f of fd.getAll("files")) log.files.push(typeof f === "string" ? "text" : (f.name || "?") + " | " + (f.type || "bez typu") + " | " + f.size);
      log.text = String(fd.get("text") || "").length + String(fd.get("url") || "").length + String(fd.get("title") || "").length;
      const cache = await caches.open("aloiz-share");
      for (const k of await cache.keys()) await cache.delete(k);
      const text = [fd.get("text"), fd.get("url")].filter(Boolean).join("\n") || fd.get("title") || "";
      const meta = { text: String(text), files: [] };
      let i = 0;
      for (const f of fd.getAll("files")) {
        if (!f || typeof f === "string") continue;
        const key = "/share-file/" + i++;
        await cache.put(key, new Response(f, { headers: { "Content-Type": f.type || "application/octet-stream" } }));
        meta.files.push({ key, name: f.name || "soubor", type: f.type || "" });
      }
      await cache.put("/share-meta", new Response(JSON.stringify(meta), { headers: { "Content-Type": "application/json" } }));
      log.step = "sw-ok";
    } catch (err) { log.err = String(err && err.message || err); /* nic, aplikace se jen otevře */ }
    await shareLog(log);
    return Response.redirect("/?share=1", 303);
  })());
});

// Dočasný záznam pro hledání chyby sdílení (stránka /sdileni-test), drží posledních 10 sdílení.
async function shareLog(entry) {
  try {
    const c = await caches.open("aloiz-share-log");
    const r = await c.match("/share-log");
    const list = r ? await r.json() : [];
    list.push(entry);
    await c.put("/share-log", new Response(JSON.stringify(list.slice(-10)), { headers: { "Content-Type": "application/json" } }));
  } catch (err) { /* nevadí */ }
}
