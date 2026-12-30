// EduPage (asc agenda): EduPage nemá veřejné rozhraní pro jiné aplikace. Aloiz se přihlašuje stejně jako webová
// stránka EduPage (postup převzatý z komunitní knihovny edupage-api, https://github.com/ivanhrabcak/edupage-api)
// a čte časovou osu (zprávy, domácí úkoly, akce). Když EduPage web změní, může se napojení rozbít,
// proto je vše obalené v kontrolách s technickým detailem pro ladění.
// EduPage nedává dlouhodobý klíč jako Bakaláři: přihlášení (cookie PHPSESSID) po čase vyprší
// a Aloiz se pak přihlásí znovu uloženým (zašifrovaným) heslem.
import { createHash } from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { lookup } from "node:dns/promises";
import type { TtDays, TtWork } from "@/lib/bakalari";

const TIMEOUT = 15000;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const LANG = "cs-CZ,cs;q=0.9,sk;q=0.8,en;q=0.7";

export class EduPageAuthError extends Error {}
/** Proč EduPage nejde: twofactor = účet má dvoufázové ověření, captcha = EduPage chce opsat obrázek,
 *  not_found = škola s touto adresou na EduPage není, timeout/offline/blocked/server/other jako u Bakalářů,
 *  changed = EduPage odpověděla jinak, než Aloiz čeká (nejspíš změnila web). */
export type EpReason = "twofactor" | "captcha" | "not_found" | "timeout" | "offline" | "blocked" | "server" | "changed" | "other";
export class EduPageError extends Error {
  reason: EpReason;
  constructor(message: string, reason: EpReason = "other") { super(message); this.reason = reason; }
}

/** Cookies jedné relace (jen pro *.edupage.org). */
export type Jar = Record<string, string>;

/** Subdoména školy z čehokoli, co rodič zadá: „zsnovaves“, „zsnovaves.edupage.org“ nebo celá adresa ze stránky. */
export function normalizeSubdomain(input: string): string | null {
  let s = String(input || "").trim().toLowerCase();
  if (!s) return null;
  s = s.replace(/^https?:\/\//, "").split(/[/?#]/)[0];
  if (s.endsWith(".edupage.org")) s = s.slice(0, -".edupage.org".length);
  else if (s.includes(".")) return null;
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(s) || s === "www" || s === "login1" || s === "portal") return null;
  return s;
}
export const baseUrl = (sub: string) => "https://" + sub + ".edupage.org";
export const subFromUrl = (url: string) => normalizeSubdomain(url) || "";

function httpReason(status: number): EpReason {
  if (status === 403 || status === 451 || status === 429) return "blocked";
  if (status === 404) return "not_found";
  if (status >= 500) return "server";
  return "other";
}

const cookieHeader = (jar: Jar) => Object.entries(jar).map(([k, v]) => k + "=" + v).join("; ");
function keepCookies(jar: Jar, r: Response) {
  const list = typeof r.headers.getSetCookie === "function" ? r.headers.getSetCookie() : [];
  for (const c of list) {
    const [pair] = c.split(";");
    const i = pair.indexOf("=");
    if (i <= 0) continue;
    const name = pair.slice(0, i).trim(), value = pair.slice(i + 1).trim();
    if (!value || value === "deleted" || /max-age=0/i.test(c)) delete jar[name]; else jar[name] = value;
  }
}

function allowed(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && !u.port && !u.username && (u.hostname === "edupage.org" || u.hostname.endsWith(".edupage.org"));
  } catch { return false; }
}

// Prostředník: EduPage nepřijímá spojení ze serverů Vercelu (Amazon). Když je ve Vercelu nastavené EDUPAGE_RELAY_URL
// a EDUPAGE_RELAY_SECRET, jdou požadavky přes malý Cloudflare Worker (docs/edupage-relay.js), který je pošle dál.
// Worker přepošle jen požadavky na *.edupage.org a jen s tajným klíčem; nic neukládá.
const RELAY = (process.env.EDUPAGE_RELAY_URL || "").trim();
const RELAY_SECRET = (process.env.EDUPAGE_RELAY_SECRET || "").trim();
export const relayOn = () => !!(RELAY && RELAY_SECRET);

async function relayFetch(url: string, init: RequestInit & { headers: Record<string, string> }): Promise<Response> {
  if (!relayOn()) return fetch(url, init);
  const r = await fetch(RELAY, {
    method: "POST", cache: "no-store", signal: init.signal,
    headers: { "Content-Type": "application/json", "X-Aloiz-Relay": RELAY_SECRET },
    body: JSON.stringify({ url, method: init.method || "GET", headers: init.headers, body: init.body ?? null }),
  });
  if (r.status === 401 || r.status === 403) throw new EduPageError("relay refused " + r.status + " (EDUPAGE_RELAY_SECRET?)", "other");
  const j = await r.json().catch(() => null) as { status?: number; headers?: [string, string][]; body?: string; error?: string } | null;
  if (!j || typeof j.status !== "number") throw new EduPageError("relay: " + (j?.error || "bad answer " + r.status), j?.error ? "offline" : "other");
  const h = new Headers();
  for (const [k, v] of j.headers || []) h.append(k, v);
  return new Response(j.status === 204 || j.status === 304 ? null : j.body ?? "", { status: j.status, headers: h });
}

const errCode = (e: unknown) => String((e as { cause?: { code?: string } })?.cause?.code || (e as { code?: string })?.code || "");

/** Když se se školou nejde spojit: adresy z DNS a jestli jde spojit aspoň s hlavní stránkou EduPage (bez tajných údajů). */
async function netDiag(host: string) {
  const out: string[] = [];
  try {
    const ips = await lookup(host, { all: true });
    out.push("dns " + ips.map((a) => a.address).slice(0, 4).join(","));
  } catch (e) { out.push("dns ERR " + errCode(e)); }
  for (const h of ["www.edupage.org", "login1.edupage.org"]) {
    try {
      const r = await relayFetch("https://" + h + "/", { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(6000), headers: { "User-Agent": UA } });
      out.push(h.split(".")[0] + "=" + r.status);
    } catch (e) { out.push(h.split(".")[0] + "=ERR " + (errCode(e) || (e instanceof Error ? e.name : "?"))); }
  }
  if (relayOn()) out.push("relay");
  return out.join(" ");
}

/** Požadavek s cookies. Přesměrování sledujeme sami (jen v rámci edupage.org), aby se cestou uložily cookies. */
async function call(jar: Jar, url: string, init: { method?: string; body?: string; headers?: Record<string, string> } = {}) {
  let cur = url, method = init.method || "GET", body = init.body;
  for (let i = 0; i < 6; i++) {
    if (!allowed(cur)) throw new EduPageError("redirect outside edupage: " + cur.slice(0, 120), "changed");
    let r: Response;
    const send = () => relayFetch(cur, {
        method, body, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(TIMEOUT),
        headers: {
          "User-Agent": UA, "Accept-Language": LANG, Accept: "text/html,application/json,*/*;q=0.8",
          ...(body ? { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "X-Requested-With": "XMLHttpRequest" } : {}),
          ...(Object.keys(jar).length ? { Cookie: cookieHeader(jar) } : {}),
          ...(init.headers || {}),
        },
      });
    try {
      // Nepovedené spojení (ne odpověď) zkusíme ještě jednou, server EduPage občas napoprvé nepřijme
      r = await send().catch((e) => { if (/CONNECT|ECONNRESET|ETIMEDOUT|EAI_AGAIN/.test(errCode(e))) return send(); throw e; });
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      const msg = e instanceof Error ? e.message + " " + errCode(e) : String(e);
      const host = new URL(cur).hostname;
      const net = await netDiag(host).catch(() => "");
      throw new EduPageError(host + ": " + msg.trim() + (net ? " | " + net : ""), name === "TimeoutError" || name === "AbortError" ? "timeout" : "offline");
    }
    keepCookies(jar, r);
    const loc = r.headers.get("location");
    if (r.status < 300 || r.status >= 400 || !loc) return { r, url: cur };
    cur = new URL(loc, cur).toString();
    if (r.status !== 307 && r.status !== 308) { method = "GET"; body = undefined; }
  }
  throw new EduPageError("too many redirects", "changed");
}

// Kódování RPC požadavků přihlašovací stránky (edubarUtils.js): form data → deflate → base64, k tomu sha1.
const enc = (v: string) => encodeURIComponent(v);
const form = (d: Record<string, string>) => Object.entries(d).map(([k, v]) => enc(k) + "=" + enc(v)).join("&");
function rpcBody(params: Record<string, unknown>) {
  const eqap = "dz:" + deflateRawSync(Buffer.from(form({ rpcparams: JSON.stringify(params) }), "utf8")).toString("base64");
  return form({ eqap, eqacs: createHash("sha1").update(eqap).digest("hex"), eqaz: "1" });
}
function rpcParse(text: string): Record<string, unknown> | null {
  let s = String(text || "").trim();
  if (!s) return null;
  if (s.startsWith("eqwd:") || s.startsWith("eqz:")) {
    const raw = Buffer.from(s.slice(s.indexOf(":") + 1), "base64");
    s = raw.toString("utf8");
    if (!/^\s*[{[]/.test(s)) { try { s = inflateRawSync(raw).toString("utf8"); } catch { /* necháme jak je */ } }
  }
  try { const j = JSON.parse(s); return j && typeof j === "object" ? j : null; } catch { return null; }
}

const isTwoFactor = (url: string, html: string) => /twofactor/i.test(url) || html.includes("twofactorlogin.js");
const hasUserhome = (html: string) => html.includes("userhome(");
const looksLoggedOut = (url: string, html: string) => /\/login\b|edubarLogin/i.test(url) || (!hasUserhome(html) && /edubarLogin\.php|cmd=MainLogin|loginForm/i.test(html));

/** Kontrola po přihlášení: stránka /user/ musí obsahovat data účtu. */
/** Vrací subdoménu, kde přihlášení skončilo, nebo "" (data účtu na stránce nejsou). */
function finish(url: string, html: string, how: string): string {
  if (isTwoFactor(url, html)) throw new EduPageError("two-factor (" + how + ")", "twofactor");
  if (!hasUserhome(html)) return "";
  return normalizeSubdomain(url) || "?";
}

/** Přihlášení jako na webu (mainlogin.js): getToken, login, přesměrování. Vrací null, když tenhle postup nejde použít. */
async function loginRpc(jar: Jar, base: string, username: string, password: string, notes: string[]): Promise<string | false | null> {
  const page = await call(jar, base + "/login/?cmd=MainLogin");
  if (page.r.status === 404) throw new EduPageError("login page 404", "not_found");
  if (!page.r.ok) { notes.push("rpc page " + page.r.status); return null; }
  await page.r.text().catch(() => "");
  const t = await call(jar, base + "/login/?cmd=MainLogin&akcia=getToken", { method: "POST", body: rpcBody({ username, edupage: "" }) });
  const tj = rpcParse(await t.r.text().catch(() => ""));
  const token = tj && typeof tj.token === "string" ? tj.token : "";
  if (!t.r.ok || !token) { notes.push("rpc token " + t.r.status + (tj ? " " + JSON.stringify(tj).slice(0, 80) : "")); return null; }
  const l = await call(jar, base + "/login/?cmd=MainLogin&akcia=login", {
    method: "POST",
    body: rpcBody({ username, password, userToken: token, edupage: "", ctxt: "", tu: null, gu: null, au: null }),
  });
  const lj = rpcParse(await l.r.text().catch(() => ""));
  const err = (lj?.err || null) as { error_id?: string; error_text?: string } | null;
  const redirect = typeof lj?.redirectUrl === "string" ? lj.redirectUrl : "";
  if (!l.r.ok || !lj) { notes.push("rpc login " + l.r.status); return null; }
  if (!redirect) {
    notes.push("rpc err " + String(err?.error_id || "?") + (err?.error_text ? " " + String(err.error_text).slice(0, 60) : ""));
    if (err?.error_id && /captcha/i.test(err.error_id)) throw new EduPageError("captcha", "captcha");
    if (err?.error_id && /2fa|twofactor/i.test(err.error_id)) throw new EduPageError("two-factor", "twofactor");
    return err?.error_id && err.error_id !== "invalid_token" ? false : null;
  }
  const done = await call(jar, new URL(redirect, base).toString());
  const html = await done.r.text().catch(() => "");
  const at = finish(done.url, html, "rpc");
  if (at) return at;
  notes.push("rpc after " + new URL(done.url).pathname);
  return null;
}

/** Starší přihlášení formulářem (edubarLogin.php), záloha pro školy se starší verzí. */
async function loginForm(jar: Jar, base: string, username: string, password: string, notes: string[]): Promise<string | false> {
  const page = await call(jar, base + "/login/?cmd=MainLogin");
  const html0 = await page.r.text().catch(() => "");
  if (page.r.status === 404) throw new EduPageError("login page 404", "not_found");
  if (!page.r.ok) throw new EduPageError("login page http " + page.r.status, httpReason(page.r.status));
  const csrf = (html0.split('"csrftoken":"')[1] || "").split('"')[0];
  if (!csrf) { notes.push("form no csrf"); throw new EduPageError(notes.join("; "), "changed"); }
  const res = await call(jar, base + "/login/edubarLogin.php", { method: "POST", body: form({ csrfauth: csrf, username, password }) });
  const html = await res.r.text().catch(() => "");
  if (/cap=1|lerr=b43b43/.test(res.url)) throw new EduPageError("captcha", "captcha");
  if (/bad=1/.test(res.url)) return false;
  const at = finish(res.url, html, "form");
  if (at) return at;
  // Některé školy přesměrují na úvodní stránku: data účtu jsou pak na /user/
  const u = await call(jar, base + "/user/");
  const h2 = await u.r.text().catch(() => "");
  const at2 = finish(u.url, h2, "form-user");
  if (at2) return at2;
  notes.push("form after " + new URL(res.url).pathname + " " + res.r.status);
  throw new EduPageError(notes.join("; "), "changed");
}

/** Přihlásí se a vrátí cookies relace a subdoménu, kde je účet (EduPage může přesměrovat na jinou školu).
 *  Špatné jméno nebo heslo = EduPageAuthError. */
export async function login(sub: string, username: string, password: string): Promise<{ jar: Jar; sub: string }> {
  const base = baseUrl(sub), notes: string[] = [];
  const jar: Jar = {};
  const rpc = await loginRpc(jar, base, username, password, notes).catch((e) => {
    if (e instanceof EduPageError && ["not_found", "twofactor", "captcha", "offline", "timeout"].includes(e.reason)) throw e;
    notes.push("rpc: " + (e instanceof Error ? e.message : String(e)).slice(0, 80));
    return null;
  });
  if (rpc) return { jar, sub: rpc === "?" ? sub : rpc };
  // Záloha: starší formulář. Odmítl-li už nový postup heslo a formulář nic jasného neřekne, bereme to jako špatné heslo.
  const jar2: Jar = {};
  let ok: string | false;
  try { ok = await loginForm(jar2, base, username, password, notes); }
  catch (e) { if (rpc === false && e instanceof EduPageError && e.reason === "changed") throw new EduPageAuthError(notes.join("; ")); throw e; }
  if (!ok) throw new EduPageAuthError("bad credentials; " + notes.join("; "));
  return { jar: jar2, sub: ok === "?" ? sub : ok };
}

// ---------- data ----------
export type EpUser = { userid: string; name: string; students: string[]; school: string; gsechash: string };
/** Číselníky ze stránky účtu, které potřebuje rozvrh: žáci účtu a názvy předmětů, učitelů a učeben podle čísla. */
export type EpBook = { students: { id: string; name: string }[]; subjects: Record<string, string>; shorts?: Record<string, string>; teachers: Record<string, string> };
export type EpItem = {
  timelineid?: string; typ?: string; text?: string; data?: string | Record<string, unknown>; timestamp?: string; cas_pridania?: string;
  cas_udalosti?: string; user_meno?: string; vlastnik?: string; vlastnik_meno?: string; removed?: string | number;
  reakcia_na?: string; pomocny_zaznam?: string | number;
};

/** JSON z volání userhome({...}); na stránce. Konec hledáme postupně podle „);“, protože JSON může obsahovat cokoli. */
function userhomeJson(html: string): Record<string, unknown> | null {
  const start = html.indexOf("userhome(") + "userhome(".length;
  let end = start;
  for (let n = 0; n < 400; n++) {
    end = html.indexOf(");", end + 1);
    if (end < 0) return null;
    try { const j = JSON.parse(html.slice(start, end).replace(/[\t\r\n]/g, "")); if (j && typeof j === "object") return j; } catch { /* hledat dál */ }
  }
  return null;
}

/** Načte /user/ (data účtu i poslední položky časové osy). Když relace vypršela, vrátí null. */
export async function home(jar: Jar, sub: string): Promise<{ user: EpUser; items: EpItem[]; book: EpBook } | null> {
  const res = await call(jar, baseUrl(sub) + "/user/");
  const html = await res.r.text().catch(() => "");
  if (res.r.status === 404) throw new EduPageError("user page 404", "not_found");
  if (!res.r.ok) throw new EduPageError("user page http " + res.r.status, httpReason(res.r.status));
  if (!hasUserhome(html)) {
    if (looksLoggedOut(res.url, html) || isTwoFactor(res.url, html)) return null;
    throw new EduPageError("user page without data (" + new URL(res.url).pathname + ")", "changed");
  }
  const d = userhomeJson(html);
  if (!d) throw new EduPageError("userhome not json", "changed");
  const gsechash = (html.split('ASC.gsechash="')[1] || "").split('"')[0];
  const userid = String(d.userid || "");
  const myId = (userid.match(/-?\d+/) || [""])[0];
  const dbi = (d.dbi || {}) as Record<string, Record<string, Record<string, unknown>>>;
  const studs = Object.entries(dbi.students || {});
  const full = (s: Record<string, unknown>) => [s.firstname, s.lastname].filter(Boolean).join(" ").trim();
  const own = /^rodic/i.test(userid) ? studs.filter(([, s]) => [s.parent1id, s.parent2id, s.parent3id].map(String).includes(myId))
    : /^student/i.test(userid) ? studs.filter(([id]) => id === myId) : [];
  const students = own.map(([, s]) => full(s));
  const labels = (t: unknown, pick: (x: Record<string, unknown>) => string) => Object.fromEntries(Object.entries((t || {}) as Record<string, Record<string, unknown>>).map(([id, x]) => [id, pick(x || {})]));
  const book: EpBook = {
    students: own.map(([id, s]) => ({ id, name: full(s) || id })),
    subjects: labels(dbi.subjects, (x) => String(x.name || x.short || "")),
    shorts: labels(dbi.subjects, (x) => String(x.short || "")),
    teachers: labels(dbi.teachers, (x) => full(x) || String(x.short || "")),
  };
  const row = (d.userrow || {}) as Record<string, unknown>;
  const name = [row.p_meno, row.p_priezvisko].filter(Boolean).join(" ").trim() || [row.Meno, row.Priezvisko].filter(Boolean).join(" ").trim();
  const ed = (d._edubar || {}) as Record<string, unknown>;
  const school = String(ed.schoolName || (d as Record<string, unknown>).schoolName || "").slice(0, 200);
  const items = Array.isArray(d.items) ? (d.items as EpItem[]) : [];
  return { user: { userid, name, students: students.filter(Boolean), school, gsechash }, items, book };
}

/** Časová osa od data (zprávy, úkoly, akce…). */
export async function timeline(jar: Jar, sub: string, since: string): Promise<EpItem[] | null> {
  const res = await call(jar, baseUrl(sub) + "/timeline/?module=todo&filterTab=&akcia=getData&filterTab=messages", {
    method: "POST", body: form({ datefrom: since }),
  });
  const text = await res.r.text().catch(() => "");
  if (!res.r.ok) throw new EduPageError("timeline http " + res.r.status, httpReason(res.r.status));
  const j = rpcParse(text);
  if (!j) {
    if (looksLoggedOut(res.url, text)) return null;
    throw new EduPageError("timeline not json: " + text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 80), "changed");
  }
  if (j.status === "notlogged") return null;
  if (!Array.isArray(j.timelineItems)) throw new EduPageError("timeline: no items (" + Object.keys(j).slice(0, 6).join(",") + ")", "changed");
  return j.timelineItems as EpItem[];
}

export function itemData(i: EpItem): Record<string, unknown> {
  if (i.data && typeof i.data === "object") return i.data;
  try { const d = JSON.parse(String(i.data || "{}")); return d && typeof d === "object" ? d : {}; } catch { return {}; }
}

// ---------- rozvrh (modul Rozvrh) ----------
type EpCard = { type?: string; date?: string; uniperiod?: string | number; starttime?: string; endtime?: string; subjectid?: string | number; name?: string;
  teacherids?: (string | number)[]; changed?: unknown; removed?: unknown; cancelled?: unknown };

/** Skutečné dny rozvrhu z položek „ttitems“. Popis rozhraní neexistuje, proto se bere jen to, co má datum, čas a název. */
export function parseCards(cards: EpCard[], book: EpBook): TtDays {
  const out: TtDays = {}, clock = (t?: string) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || "")); return m ? m[1].padStart(2, "0") + ":" + m[2] : ""; };
  const list = (ids: (string | number)[] | undefined, map: Record<string, string>) => (Array.isArray(ids) ? ids : []).map((x) => map[String(x)] || "").filter(Boolean).join(", ");
  for (const c of cards) {
    const date = String(c.date || "").slice(0, 10), from = clock(c.starttime), to = clock(c.endtime);
    const s = (book.subjects[String(c.subjectid ?? "")] || c.name || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !from || !to || !s) continue;
    const gone = !!c.removed || !!c.cancelled || c.type === "absent", n = String(c.uniperiod ?? "").trim();
    (out[date] ||= { l: [] }).l.push({ n: /^\d{1,2}$/.test(n) ? n : "", from, to, s: s.slice(0, 80), a: (book.shorts?.[String(c.subjectid ?? "")] || "").trim().slice(0, 12), t: list(c.teacherids, book.teachers).slice(0, 60),
      c: gone ? "x" : c.changed || (c.type && c.type !== "card") ? "c" : "", i: "" });
  }
  return out;
}

/** Rozvrh žáka od–do (stejný požadavek, jaký posílá stránka Rozvrh na webu EduPage). */
export async function timetable(jar: Jar, sub: string, gsechash: string, studentId: string, from: string, to: string, book: EpBook): Promise<TtDays> {
  const res = await call(jar, baseUrl(sub) + "/timetable/server/currenttt.js?__func=curentttGetData", {
    method: "POST", headers: { "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify({ __args: [null, { year: Number(from.slice(5, 7)) >= 8 ? Number(from.slice(0, 4)) : Number(from.slice(0, 4)) - 1, datefrom: from, dateto: to, table: "students", id: studentId,
      showColors: true, showIgroupsInClasses: false, showOrig: true, log: "CurrentTTView" }], __gsh: gsechash }),
  });
  const text = await res.r.text().catch(() => "");
  if (!res.r.ok) throw new EduPageError("timetable http " + res.r.status, httpReason(res.r.status));
  const j = rpcParse(text), r = (j?.r || null) as { ttitems?: EpCard[]; error?: unknown } | null;
  if (!r || !Array.isArray(r.ttitems)) throw new EduPageError("timetable: no items (" + Object.keys(r || j || {}).slice(0, 6).join(",") + ")", "changed");
  return parseCards(r.ttitems, book);
}

/** Domácí úkoly a písemky z časové osy. Den je v „cas_udalosti“ (u úkolu termín odevzdání), předmět v datech pod číslem. */
const EP_WORK: Record<string, "test" | "hw"> = { homework: "hw", etesthw: "hw", bexam: "test", sexam: "test", oexam: "test", rexam: "test", pexam: "test", testing: "test" };
export function parseWork(items: EpItem[], book: EpBook, student: { id: string; name: string }): TtWork[] {
  const out: TtWork[] = [];
  for (const i of items) {
    const k = EP_WORK[i.typ || ""];
    if (!k || !i.timelineid || String(i.removed || "0") === "1") continue;
    // Víc dětí v jednom účtu: jen to, co je výslovně pro tohle dítě, ať se úkol neukáže u sourozence
    if (book.students.length > 1 && !(i.user_meno || "").includes(student.name)) continue;
    const x = itemData(i), subj = String(x.predmetid ?? x.subjectid ?? ""), when = [i.cas_udalosti, x.date, x.datum].map((v) => String(v || "").slice(0, 10)).find((v) => /^\d{4}-\d{2}-\d{2}$/.test(v)) || "";
    const text = [x.nazov, x.popis, i.text].map((v) => (typeof v === "string" ? v.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : "")).filter(Boolean);
    if (when) out.push({ id: "ep:" + i.timelineid, k, d: when, s: book.subjects[subj] || "", a: book.shorts?.[subj] || "", x: [...new Set(text)].join(" · ").slice(0, 300) });
  }
  return out;
}
