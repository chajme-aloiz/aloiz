// iCanteen (Z-WARE): objednávání obědů ve školních jídelnách.
// Veřejné rozhraní pro jiné aplikace neexistuje a každá jídelna má vlastní server (např. https://jidelna.skola.cz).
// Čteme proto webové stránky tak, jak je vidí rodič v prohlížeči, podle komunitní knihovny
// https://github.com/tomapli/canteenlib (MIT). Stránky se mezi verzemi iCanteenu liší, proto je vše obalené v kontrolách.
// Přihlášení: adresa jídelny + jméno + heslo. Při každém čtení nebo změně se přihlásí znovu, heslo leží jen
// zašifrované na serveru (lib/secret-box). Objednání i zrušení je jedno klepnutí na odkaz u jídla (dbProcessOrder.jsp).
import { StravaAuthError as AuthError, StravaError as LunchError, type Account, type Day, type Meal } from "@/lib/strava";

const TIMEOUT = 15000;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36";

/**
 * Adresa jídelny z toho, co rodič vloží (i celý odkaz z prohlížeče): jen schéma, server a port.
 * Vnitřní a místní adresy odmítne, ať server nevolá nic mimo internet.
 * Vždy https: přes http by jméno a heslo šly internetem nezašifrovaně.
 */
export function canteenUrl(input: string): string | null {
  let s = String(input || "").trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  let u: URL;
  try { u = new URL(s); } catch { return null; }
  const host = u.hostname.toLowerCase();
  if (!host.includes(".") || host.endsWith(".local") || host.endsWith(".internal") || host === "localhost") return null;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.startsWith("[")) return null;
  // Některé jídelny mají iCanteen v podsložce (…/icanteen), jinak stačí kořen
  const path = u.pathname.replace(/\/(faces|web|login|j_spring_security_check)(\/.*)?$/i, "").replace(/\/+$/, "");
  return "https://" + u.host + (path && path !== "/" ? path : "");
}

type Item = Meal & { url: string };

export class Session {
  private cookies = new Map<string, string>();
  account: Account = { name: "", canteen: "", balance: null, currency: "Kč" };
  version = "";
  public base: string;
  // Dřív připojená adresa může být uložená s http
  constructor(base: string) { this.base = base.replace(/^http:/i, "https:"); }

  private headers(extra: Record<string, string> = {}) {
    const h: Record<string, string> = { "User-Agent": UA, Accept: "text/html,application/xhtml+xml,*/*", "Accept-Language": "cs-CZ,cs;q=0.9", ...extra };
    if (this.cookies.size) h.Cookie = [...this.cookies].map(([k, v]) => k + "=" + v).join("; ");
    return h;
  }
  private keepCookies(r: Response) {
    const list = (r.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie?.() || [];
    for (const c of list) {
      const [pair] = c.split(";"); const i = pair.indexOf("=");
      if (i <= 0) continue;
      const k = pair.slice(0, i).trim(), v = pair.slice(i + 1).trim();
      if (v) this.cookies.set(k, v); else this.cookies.delete(k);
    }
  }
  private async send(path: string, init: RequestInit = {}): Promise<Response> {
    const url = (/^https?:/.test(path) ? path : this.base + path).replace(/^http:/i, "https:");
    try {
      const r = await fetch(url, { ...init, headers: this.headers(init.headers as Record<string, string>), redirect: "manual", signal: AbortSignal.timeout(TIMEOUT), cache: "no-store" });
      this.keepCookies(r);
      return r;
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      const msg = e instanceof Error ? (e.message + " " + String((e as { cause?: { code?: string } }).cause?.code || "")) : String(e);
      throw new LunchError(path.replace(this.base, "") + ": " + msg.trim(), name === "TimeoutError" || name === "AbortError" ? "timeout" : "offline");
    }
  }
  /** GET, přesměrování sleduje sám (kvůli cookies), vrátí HTML. */
  private async get(path: string): Promise<string> {
    let url = path;
    for (let i = 0; i < 5; i++) {
      const r = await this.send(url);
      if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
        url = new URL(r.headers.get("location")!, /^https?:/.test(url) ? url : this.base + url).toString();
        continue;
      }
      const text = await r.text();
      if (r.status === 403 || r.status === 429 || r.status === 451) throw new LunchError(path + " http " + r.status, "blocked");
      if (r.status >= 400) throw new LunchError(path + " http " + r.status, r.status >= 500 ? "server" : "changed");
      return text;
    }
    throw new LunchError(path + ": too many redirects", "changed");
  }

  async login(user: string, pass: string) {
    const home = await this.get("/");
    const v = /iCanteen\s+(\d+\.\d+\.\d+)/.exec(home);
    this.version = v ? v[1] : "";
    if (!/j_spring_security_check|iCanteen/i.test(home)) throw new LunchError("not an iCanteen page", "changed");
    const csrf = this.cookies.get("XSRF-TOKEN") || /name="_csrf"\s+value="([^"]+)"/.exec(home)?.[1] || "";
    const body = new URLSearchParams({
      j_username: user, j_password: pass, terminal: "false", _csrf: csrf, _spring_security_remember_me: "on",
      targetUrl: "/faces/secured/main.jsp?terminal=false&status=true&printer=&keyboard=",
    });
    const r = await this.send("/j_spring_security_check", {
      method: "POST", body: body.toString(), headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: new URL(this.base).origin, Referer: this.base + "/" },
    });
    const loc = r.headers.get("location") || "";
    await r.text().catch(() => "");
    if (r.status === 403 || r.status === 429) throw new LunchError("login http " + r.status, "blocked");
    if (/login_error|error=|login\?/i.test(loc)) throw new AuthError("iCanteen: bad login");
    if (r.status < 300 || r.status >= 400) throw new LunchError("login http " + r.status, r.status >= 500 ? "server" : "changed");
    // Kontrola: chráněná stránka se po přihlášení nesmí vrátit na přihlašovací formulář
    const page = await this.get("/web/setting");
    if (isLoginPage(page)) throw new AuthError("iCanteen: bad login");
    const pick = (re: RegExp) => clean(re.exec(page)?.[1] || "");
    const name = [pick(/jméno:\s*<b>([^<]*)<\/b>/i), pick(/příjmení:\s*<b>([^<]*)<\/b>/i)].filter(Boolean).join(" ") || user;
    const title = clean(/<title>([^<]*)<\/title>/i.exec(home)?.[1] || "").replace(/^iCanteen\s*[-–|]?\s*/i, "");
    const kredit = /id="Kredit"[^>]*>([^<&]+)/i.exec(page)?.[1];
    this.account = { name, canteen: title || new URL(this.base).hostname, balance: kredit ? numCz(kredit) : null, currency: "Kč" };
  }

  async logout() {
    try { await this.send("/j_spring_security_logout"); } catch { /* relace stejně vyprší */ }
  }

  /** Jídelníček s objednávkami: celý měsíc z month.jsp, chybějící dny se dočtou po jednom z main.jsp. */
  async items(): Promise<Item[]> {
    const today = new Date(Date.now() + 3600_000).toISOString().slice(0, 10);
    // Jako prohlížeč: nejdřív dnešní den, jinak některé verze měsíc nevydají
    const first = await this.get("/faces/secured/main.jsp?day=" + today + "&terminal=false&printer=false&keyboard=false");
    if (isLoginPage(first)) throw new AuthError("iCanteen: session lost");
    const out = new Map<string, Item[]>();
    const add = (list: Item[]) => { for (const it of list) out.set(it.date, [...(out.get(it.date) || []).filter((x) => x.url !== it.url || !it.url), it]); };
    let month: Item[] = [];
    try { month = parseItems(await this.get("/faces/secured/month.jsp?terminal=false&printer=false&keyboard=false")); } catch { /* starší verze měsíc nemají */ }
    if (month.length) add(month);
    else {
      add(parseItems(first, today));
      // Dny, které jídelna nabízí (odkazy „day=…“ v menu), nejvýš 14 dní dopředu
      const days = [...new Set([...first.matchAll(/day=(\d{4}-\d{2}-\d{2})/g)].map((m) => m[1]))]
        .filter((d) => d > today && d <= addDays(today, 21)).sort().slice(0, 14);
      for (const d of days) {
        try { add(parseItems(await this.get("/faces/secured/main.jsp?day=" + d + "&terminal=false&printer=false&keyboard=false"), d)); } catch { /* jeden den nevadí */ }
      }
    }
    return [...out.values()].flat();
  }

  async menu(): Promise<Day[]> { return toDays(await this.items()); }

  /** Klepnutí na odkaz u jídla (objednat, zrušit nebo vyměnit). Odpověď je krátké XML/HTML. */
  async toggle(url: string) {
    const text = await this.get("/faces/secured/" + url.replace(/^\/?(faces\/secured\/)?/, ""));
    if (isLoginPage(text)) throw new AuthError("iCanteen: session lost");
    if (/<error>|chyba|nelze|fail/i.test(text.slice(0, 2000)) && !/jidWrap/.test(text)) {
      throw new LunchError(clean(text.replace(/<[^>]+>/g, " ")).slice(0, 160) || "order failed", /kredit|nedostatek/i.test(text) ? "balance" : "other");
    }
  }

  /** Technický detail pro hledání chyb: verze a co je u jídel vidět (bez názvů). */
  async raw() {
    const items = await this.items();
    return { version: this.version, count: items.length, rows: items.slice(0, 40).map((i) => ({ date: i.date, code: i.code, label: i.label, ordered: i.ordered, canOrder: i.canOrder, canCancel: i.canCancel, url: i.url.replace(/(token|time)=[^&]+/g, "$1=…").slice(0, 120) })) };
  }
}

const isLoginPage = (html: string) => /j_spring_security_check/.test(html) && !/jidWrap|Kredit"/.test(html);
const clean = (s: string) => s.replace(/&nbsp;| /g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
function numCz(s: string): number | null {
  const n = parseFloat(String(s).replace(/\s|&nbsp;/g, "").replace(",", ".").replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : null;
}
function addDays(iso: string, n: number) {
  const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
}

/**
 * Bloky jídel z main.jsp / month.jsp. Každé jídlo začíná <div class="jidWrapLeft"> (tlačítko objednat/zrušit)
 * a končí ikonou stavu (fa-clock / fa-ban …). Den nese id „day-YYYY-MM-DD“ (v bloku, nebo nad ním u denní stránky).
 */
export function parseItems(html: string, dayHint = ""): Item[] {
  const out: Item[] = [];
  const starts = [...html.matchAll(/<div class="jidWrapLeft"/g)].map((m) => m.index!);
  for (let i = 0; i < starts.length; i++) {
    const block = html.slice(starts[i], starts[i + 1] ?? starts[i] + 8000);
    // Den: z odkazu objednávky (day=…), pak „day-…“ v bloku po ikonu stavu (jako canteenlib),
    // pak nejbližší „day-…“ před blokem, nakonec den stránky
    const own = block.slice(0, (/fa-clock|fa-ban/.exec(block)?.index ?? block.length));
    const before = html.slice(Math.max(0, starts[i] - 20000), starts[i]);
    const dm = /ajaxOrder\([^)]*?day=(\d{4}-\d{2}-\d{2})/.exec(own) || /day-(\d{4}-\d{2}-\d{2})/.exec(own) || [...before.matchAll(/day-(\d{4}-\d{2}-\d{2})/g)].pop();
    const date = dm ? dm[1] : dayHint;
    if (!date) continue;
    const o = block.replace(/\s+/g, " ");
    const ordered = /Máte objednáno/i.test(o) && !/Nemáte objednáno/i.test(o);
    const locked = /nelze zrušit|nelze objednat|nelze změnit/i.test(o);
    const orderUrl = /ajaxOrder\(\s*this\s*,\s*'([^']+)'/.exec(o)?.[1]?.replace(/&amp;/g, "&") || "";
    const label = clean(/<span class="smallBoldTitle[^"]*"[^>]*>([^<]+)</.exec(o)?.[1] || "");
    const center = /<div class="jidWrapCenter[^>]*>([\s\S]*?)<\/div>/.exec(o)?.[1] || "";
    // Za každou částí oběda (polévka, hlavní jídlo, nápoj …) bývají alergeny v <sub>…</sub>: části dáme každou na řádek
    const subs = [...center.matchAll(/<sub>([\s\S]*?)<\/sub>/gi)].map((m) => m[1]);
    const name = center.split(/<sub>[\s\S]*?<\/sub>/i)
      .map((part) => clean(part.replace(/<br\s*\/?>/gi, ",").replace(/<[^>]+>/g, " ")).replace(/\s+,/g, ",").replace(/^[,;\s]+|[,;\s]+$/g, ""))
      .filter(Boolean).map((p) => p.charAt(0).toLocaleUpperCase("cs") + p.slice(1)).join("\n");
    const allergens = [...new Set(subs.join(" ").replace(/<[^>]+>/g, " ").match(/\b\d{1,2}\b/g) || [])];
    const price = numCz(/Cena (?:objednaného jídla|při objednání jídla)[^>]*>([^<&]+)/i.exec(o)?.[1] || /Cena[^:]*:\s*(?:&nbsp;)?([\d,]+)/i.exec(o)?.[1] || "") || 0;
    if (!name && !orderUrl) continue;
    const type = /type=(\w+)/.exec(orderUrl)?.[1] || "";
    out.push({
      key: "", veta: "", url: orderUrl, date, kind: kindOf(label, name), code: "", label: label || "Oběd", name: name || label,
      price, ordered: ordered || type === "delete",
      canOrder: !!orderUrl && !locked && type !== "delete", canCancel: !!orderUrl && !locked && (ordered || type === "delete"), allergens,
    });
  }
  return out;
}

function kindOf(label: string, name: string): Meal["kind"] {
  if (/pol[ée]vk|pol[íi]vk/i.test(label) || (!label && /^pol[ée]vka/i.test(name))) return "soup";
  if (/sva[čc]ina|p[řr]esn[íi]d|sn[íi]dan|ve[čc]e[řr]e|pit[íi]|n[áa]poj|bal[íi][čc]ek/i.test(label)) return "other";
  return "main";
}

/** Rozdělí jídla do dnů a dá jim stálé klíče (den:O1, O2 … podle pořadí, PO polévka, X1 ostatní). */
export function toDays(items: Item[]): Day[] {
  const days = new Map<string, Day>();
  const seen = new Map<string, Record<string, number>>();
  for (const it of items) {
    const d = days.get(it.date) || { date: it.date, off: false, meals: [] };
    days.set(it.date, d);
    const n = seen.get(it.date) || {}; seen.set(it.date, n);
    const p = it.kind === "soup" ? "PO" : it.kind === "main" ? "O" : "X";
    n[p] = (n[p] || 0) + 1;
    const code = p === "PO" && n[p] === 1 ? "PO" : p + n[p];
    d.meals.push({ ...it, code, key: it.date + ":" + code, veta: it.url } as Meal);
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export async function withLogin<T>(base: string, user: string, pass: string, fn: (s: Session) => Promise<T>): Promise<{ result: T; account: Account }> {
  const s = new Session(base);
  await s.login(user, pass);
  try {
    return { result: await fn(s), account: s.account };
  } finally {
    await s.logout();
  }
}

export type ChangeResult = { days: Day[]; changed: number; late: string[]; failed: string[] };

/**
 * Stejné chování jako Strava.cz: cancel = dny, kdy zrušit všechna objednaná jídla; order = klíče (den:druh).
 * iCanteen při objednání jiné varianty téhož dne tu starou sám zruší (odkaz type=reorder).
 */
export async function change(s: Session, cancel: string[], order: string[]): Promise<ChangeResult> {
  const days = await s.menu();
  const byKey = new Map(days.flatMap((d) => d.meals.map((m) => [m.key, m] as const)));
  const late = new Set<string>(), failed: string[] = [];
  const steps: { m: Meal; on: boolean }[] = [];
  for (const date of cancel) {
    for (const m of days.find((x) => x.date === date)?.meals || []) {
      if (!m.ordered) continue;
      if (m.canCancel && m.veta) steps.push({ m, on: false }); else if (m.kind !== "soup") late.add(date);
    }
  }
  for (const key of order) {
    const m = byKey.get(key);
    if (!m) { failed.push(key); continue; }
    if (m.ordered) continue;
    if (!m.canOrder || !m.veta) { late.add(m.date); continue; }
    steps.push({ m, on: true });
  }
  if (!steps.length) return { days, changed: 0, late: [...late], failed };
  let lastErr: unknown = null;
  for (const st of steps) {
    try { await s.toggle(st.m.veta); } catch (e) { if (e instanceof AuthError) throw e; lastErr = e; }
  }
  const fresh = await s.menu();
  const now = new Map(fresh.flatMap((d) => d.meals.map((m) => [m.key, m] as const)));
  let changed = 0;
  for (const st of steps) {
    if (now.get(st.m.key)?.ordered === st.on) changed++;
    else failed.push(st.m.key);
  }
  if (lastErr && !changed) throw lastErr;
  return { days: fresh, changed, late: [...late], failed };
}
