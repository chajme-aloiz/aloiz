// WebKredit (ANETE, v mobilu aplikace MobilKredit 2): objednávání obědů ve školních jídelnách a menzách.
// Veřejné rozhraní pro jiné aplikace není a každá jídelna má vlastní server (např. https://stravovani.bigy.cz).
// Používáme stejné JSON volání, jaké dělá webová aplikace WebKredit v prohlížeči (…/Api/App/Login,
// …/Api/Ordering/Menu, …/Api/Ordering/Orders). Popis podle otevřeného projektu borrusik/unizaapp.
// Přihlášení: adresa jídelny + jméno + heslo; relace jsou cookies Anete2 a AneteWebKredit2. Heslo leží jen
// zašifrované na serveru (lib/secret-box), při každém čtení nebo změně se přihlásí znovu.
import { StravaAuthError as AuthError, StravaError as LunchError, type Account, type Day, type Meal } from "@/lib/strava";
import { canteenUrl as hostUrl } from "@/lib/icanteen";

const TIMEOUT = 15000;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36";
const DAYS = 14;

/** Adresa jídelny z toho, co rodič vloží (i …/Ordering/Menu z prohlížeče): server + případná podsložka (…/WebKredit). */
export function canteenUrl(input: string): string | null {
  const u = hostUrl(String(input || "").replace(/\/(Ordering|Api|Login|Account|Information|Informations|History|Home)(\/.*)?([?#].*)?$/i, ""));
  return u ? u.replace(/[?#].*$/, "").replace(/\/+$/, "") : null;
}

type Raw = Record<string, unknown>;
type Order = { id: string; date: string; mealKindId: number; alt: number; canteenId: number; canCancel: boolean; canChangeAlt: boolean };
type Item = { date: string; mealKindId: number; mealKind: string; alt: number; name: string; price: number; canOrder: boolean; allergens: string[] };

const num = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  const n = parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const rec = (v: unknown): Raw | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : null);

/** Den v Praze (YYYY-MM-DD) z času, který WebKredit posílá v UTC (půlnoc v Praze = 22:00 / 23:00 UTC předchozího dne). */
export function pragueDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
/** Pražská půlnoc daného dne jako čas UTC (tak ho WebKredit chce v Dates / DateFrom). */
export function pragueMidnight(day: string): string {
  const base = Date.parse(day + "T00:00:00Z");
  for (const off of [1, 2]) {
    const t = new Date(base - off * 3600_000);
    if (pragueDay(t.toISOString()) === day && new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Prague", hour: "2-digit", hourCycle: "h23" }).format(t) === "00") return t.toISOString();
  }
  return new Date(base - 3600_000).toISOString();
}
const addDays = (day: string, n: number) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

export class Session {
  private cookies = new Map<string, string>();
  account: Account = { name: "", canteen: "", balance: null, currency: "Kč" };
  canteenId = 1;
  public base: string;
  constructor(base: string) { this.base = base.replace(/^http:/i, "https:"); }

  private headers(extra: Record<string, string> = {}) {
    const h: Record<string, string> = { "User-Agent": UA, Accept: "application/json, text/plain, */*", "Accept-Language": "cs-CZ,cs;q=0.9", "X-Requested-With": "XMLHttpRequest", ...extra };
    if (this.cookies.size) h.Cookie = [...this.cookies].map(([k, v]) => k + "=" + v).join("; ");
    return h;
  }
  private keepCookies(r: Response) {
    for (const c of (r.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie?.() || []) {
      const [pair] = c.split(";"); const i = pair.indexOf("=");
      if (i <= 0) continue;
      const k = pair.slice(0, i).trim(), v = pair.slice(i + 1).trim();
      if (v) this.cookies.set(k, v); else this.cookies.delete(k);
    }
  }
  private async send(path: string, init: RequestInit = {}): Promise<Response> {
    try {
      const r = await fetch(this.base + path, { ...init, headers: this.headers(init.headers as Record<string, string>), redirect: "manual", signal: AbortSignal.timeout(TIMEOUT), cache: "no-store" });
      this.keepCookies(r);
      return r;
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      const msg = e instanceof Error ? (e.message + " " + String((e as { cause?: { code?: string } }).cause?.code || "")) : String(e);
      throw new LunchError(path + ": " + msg.trim(), name === "TimeoutError" || name === "AbortError" ? "timeout" : "offline");
    }
  }
  private async json(path: string, init: RequestInit = {}): Promise<unknown> {
    const r = await this.send(path, init);
    const text = await r.text();
    if (r.status === 401 || (r.status >= 300 && r.status < 400)) throw new AuthError("WebKredit: session lost");
    if (r.status === 403 || r.status === 429 || r.status === 451) throw new LunchError(path + " http " + r.status, "blocked");
    if (r.status >= 400) throw new LunchError(path + " http " + r.status + " " + text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 120), r.status >= 500 ? "server" : "changed");
    try { return JSON.parse(text); } catch { throw new LunchError(path + ": not JSON", "changed"); }
  }

  async login(user: string, pass: string) {
    const home = await this.send("/", { headers: { Accept: "text/html" } });
    const html = await home.text();
    if (home.status >= 500) throw new LunchError("home http " + home.status, "server");
    if (home.status === 403 || home.status === 429) throw new LunchError("home http " + home.status, "blocked");
    if (home.status === 404 || (home.status < 300 && !/WebKredit|Anete|wkIndexModel/i.test(html))) throw new LunchError("not a WebKredit page", "changed");
    const r = await this.send("/Api/App/Login", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userName: user, password: pass, language: "cs" }),
    });
    const text = await r.text();
    if (r.status === 400 || r.status === 401 || r.status === 403 && !/blocked|captcha/i.test(text)) throw new AuthError("WebKredit: bad login");
    if (r.status === 429) throw new LunchError("login http 429", "blocked");
    if (r.status >= 400) throw new LunchError("login http " + r.status, r.status >= 500 ? "server" : "changed");
    const j = rec((() => { try { return JSON.parse(text); } catch { return null; } })());
    if (j && (j.success === false || j.isSuccessful === false)) throw new AuthError("WebKredit: bad login");
    if (!this.cookies.has("AneteWebKredit2")) throw new AuthError("WebKredit: bad login");
    await this.info();
  }

  /** Jméno a konto ze stránky (window.wkIndexModel), výchozí výdejna z …/Ordering/Ordering. */
  private async info() {
    try {
      const r = await this.send("/", { headers: { Accept: "text/html" } });
      const m = /window\.wkIndexModel\s*=\s*({[\s\S]*?})\s*;\s*(?:<\/script>|window\.|$)/m.exec(await r.text());
      const model = rec(rec(m ? JSON.parse(m[1]) : null)?.model);
      const u = rec(model?.user), b = rec(model?.balance);
      this.account.name = str(u?.name) || str(u?.fullName) || this.account.name;
      this.account.balance = num(b?.balance);
      this.account.currency = str(b?.currency) || str(model?.currency) || "Kč";
    } catch { /* jméno a konto nejsou nutné */ }
    try {
      const today = pragueDay(new Date().toISOString());
      const o = rec(await this.json("/Api/Ordering/Ordering?" + new URLSearchParams({ DateFrom: pragueMidnight(today), DateTo: pragueMidnight(addDays(today, DAYS)) })));
      const list = (Array.isArray(o?.canteens) ? o!.canteens as unknown[] : []).map(rec).filter(Boolean) as Raw[];
      const want = num(o?.canteenId);
      const pick = list.find((c) => num(c.id) === want) || list[0];
      if (pick) { this.canteenId = num(pick.id) || 1; this.account.canteen = str(pick.name); }
      else if (want) this.canteenId = want;
    } catch (e) { if (e instanceof AuthError) throw e; }
    if (!this.account.canteen) this.account.canteen = new URL(this.base).hostname;
  }

  async logout() {
    try { await this.send("/Api/App/Logout", { method: "POST" }); } catch { /* relace stejně vyprší */ }
  }

  private dates() {
    const today = pragueDay(new Date().toISOString());
    return Array.from({ length: DAYS }, (_, i) => addDays(today, i));
  }

  async items(): Promise<Item[]> {
    const q = new URLSearchParams({ CanteenId: String(this.canteenId) });
    for (const d of this.dates()) q.append("Dates", pragueMidnight(d));
    const raw = await this.json("/Api/Ordering/Menu?" + q);
    const out: Item[] = [];
    for (const c of Array.isArray(raw) ? raw : [raw]) {
      for (const g of (Array.isArray(rec(c)?.groups) ? rec(c)!.groups as unknown[] : [])) {
        const gr = rec(g); if (!gr) continue;
        const gDay = pragueDay(str(gr.date));
        for (const rowV of Array.isArray(gr.rows) ? gr.rows : []) {
          const it = rec(rec(rowV)?.item ?? rowV);
          if (!it || it.show === false) continue;
          const name = str(it.mealName) || str(it.name);
          if (!name) continue;
          const all = it.allergens;
          out.push({
            date: pragueDay(str(it.date)) || gDay, mealKindId: num(it.mealKindId) ?? 0, mealKind: str(it.mealKindName) || str(gr.mealKindName),
            alt: num(it.altId) ?? 0, name, price: num(it.price) ?? 0, canOrder: num(it.state) === 0,
            allergens: Array.isArray(all) ? all.map((a) => String(rec(a)?.code ?? rec(a)?.id ?? a)).filter(Boolean) : String(all || "").match(/\d{1,2}/g) || [],
          });
        }
      }
    }
    return out.filter((i) => i.date);
  }

  async orders(): Promise<Order[]> {
    const ds = this.dates();
    const raw = rec(await this.json("/Api/Ordering/Orders?" + new URLSearchParams({ ShowGrouped: "false", DateFrom: pragueMidnight(ds[0]), DateTo: pragueMidnight(ds[ds.length - 1]) })));
    const out: Order[] = [];
    for (const rowV of Array.isArray(raw?.items) ? raw!.items as unknown[] : []) {
      const o = rec(rec(rowV)?.order ?? rowV); if (!o) continue;
      const id = str(o.id) || String(num(o.id) ?? "");
      const date = pragueDay(str(o.date));
      if (!id || !date || o.inExchange === true || o.orderInExchange === true) continue;
      out.push({ id, date, mealKindId: num(o.mealKindId) ?? 0, alt: num(o.alternative) ?? 0, canteenId: num(o.canteenId) ?? this.canteenId,
        canCancel: o.canCancel === true, canChangeAlt: o.canChangeAlt === true });
    }
    return out;
  }

  async menu(): Promise<Day[]> {
    const [items, orders] = await Promise.all([this.items(), this.orders()]);
    return toDays(items, orders);
  }

  /** Objednat (POST Menu) nebo změnit / zrušit objednávku (POST Orders). Vyhodnotí results[]. */
  async order(date: string, mealKindId: number, alt: number) {
    const q = new URLSearchParams({ CanteenId: String(this.canteenId), Dates: pragueMidnight(date) });
    return check(await this.json("/Api/Ordering/Menu?" + q, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify([{ date: pragueMidnight(date), mealKindId, alternative: alt, canteenId: this.canteenId, fromExchange: false, count: 1 }]) }));
  }
  async modify(o: Order, cancel: boolean, alt = o.alt) {
    return check(await this.json("/Api/Ordering/Orders?ShowGrouped=false", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify([{ id: o.id, date: pragueMidnight(o.date), alternative: alt, canteenId: o.canteenId, cancel, isGroup: false }]) }));
  }

  async raw() {
    const [items, orders] = await Promise.all([this.items(), this.orders()]);
    return { canteenId: this.canteenId, rows: [
      ...items.slice(0, 40).map((i) => ({ date: i.date, kind: i.mealKindId + " " + i.mealKind, alt: i.alt, canOrder: i.canOrder })),
      ...orders.map((o) => ({ order: o.id, date: o.date, kind: o.mealKindId, alt: o.alt, canCancel: o.canCancel, canChangeAlt: o.canChangeAlt })),
    ] };
  }
}

function check(payload: unknown) {
  const rows = (Array.isArray(rec(payload)?.results) ? rec(payload)!.results as unknown[] : []).map(rec).filter(Boolean) as Raw[];
  if (!rows.length) throw new LunchError("WebKredit: no results", "changed");
  const bad = rows.find((r) => r.isSuccessful !== true || (num(r.validationResult) ?? 0) !== 0 || (num(r.orderResult) ?? 0) !== 0);
  if (!bad) return;
  const v = num(bad.validationResult) ?? 0, o = num(bad.orderResult) ?? 0;
  throw new LunchError("WebKredit odmítl (" + (v ? "validace " + v : "objednávka " + o) + ")", o === 99993 ? "balance" : "other");
}

const kindOf = (name: string): Meal["kind"] =>
  /pol[ée]vk|pol[íi]vk/i.test(name) ? "soup" : /sn[íi]dan|ve[čc]e[řr]|sva[čc]in|p[řr]esn[íi]d|bal[íi][čc]ek|pit[íi]/i.test(name) ? "other" : "main";

/** Jídla do dnů; klíč den:O<varianta> u obědů, PO<varianta> polévky, X<pořadí> ostatní. veta = „druh:varianta“. */
function toDays(items: Item[], orders: Order[]): Day[] {
  const days = new Map<string, Day>();
  const sorted = [...items].sort((a, b) => a.date.localeCompare(b.date) || a.mealKindId - b.mealKindId || a.alt - b.alt);
  const other = new Map<string, number>();
  for (const it of sorted) {
    const d = days.get(it.date) || { date: it.date, off: false, meals: [] };
    days.set(it.date, d);
    const kind = kindOf(it.mealKind);
    let code = kind === "main" ? "O" + it.alt : kind === "soup" ? "PO" + it.alt : "";
    if (!code || d.meals.some((m) => m.code === code)) { const n = (other.get(it.date) || 0) + 1; other.set(it.date, n); code = "X" + n; }
    const ord = orders.find((o) => o.date === it.date && o.mealKindId === it.mealKindId && o.alt === it.alt);
    d.meals.push({
      key: it.date + ":" + code, veta: it.mealKindId + ":" + it.alt, date: it.date, kind, code,
      label: it.mealKind + (sorted.filter((x) => x.date === it.date && x.mealKindId === it.mealKindId).length > 1 ? " " + (it.alt || 1) : ""),
      name: it.name, price: it.price, ordered: !!ord, canOrder: it.canOrder, canCancel: !!ord?.canCancel, allergens: it.allergens,
    });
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

/** Stejné chování jako Strava.cz: cancel = dny ke zrušení, order = klíče (den:druh) k objednání nebo výměně. */
export async function change(s: Session, cancel: string[], order: string[]): Promise<ChangeResult> {
  const [items, orders] = await Promise.all([s.items(), s.orders()]);
  const days = toDays(items, orders);
  const byKey = new Map(days.flatMap((d) => d.meals.map((m) => [m.key, m] as const)));
  const late = new Set<string>(), failed: string[] = [];
  const want = new Map<string, boolean>();
  let lastErr: unknown = null;
  const run = async (key: string, on: boolean, fn: () => Promise<void>) => {
    try { await fn(); want.set(key, on); } catch (e) { if (e instanceof AuthError) throw e; lastErr = e; failed.push(key); }
  };
  for (const date of cancel) {
    for (const m of days.find((x) => x.date === date)?.meals || []) {
      if (!m.ordered) continue;
      const [mk, alt] = m.veta.split(":").map(Number);
      const o = orders.find((x) => x.date === date && x.mealKindId === mk && x.alt === alt);
      if (o && o.canCancel) await run(m.key, false, () => s.modify(o, true));
      else if (m.kind !== "soup") late.add(date);
    }
  }
  for (const key of order) {
    const m = byKey.get(key);
    if (!m) { failed.push(key); continue; }
    if (m.ordered) continue;
    const [mk, alt] = m.veta.split(":").map(Number);
    // Jiná varianta téhož druhu už objednaná: změnit variantu, jinak objednat nově
    const other = orders.find((x) => x.date === m.date && x.mealKindId === mk && x.alt !== alt);
    if (other) {
      if (!other.canChangeAlt) { late.add(m.date); continue; }
      await run(m.key, true, () => s.modify(other, false, alt));
    } else {
      if (!m.canOrder) { late.add(m.date); continue; }
      await run(m.key, true, () => s.order(m.date, mk, alt));
    }
  }
  if (!want.size && !failed.length) return { days, changed: 0, late: [...late], failed };
  const fresh = await s.menu();
  const now = new Map(fresh.flatMap((d) => d.meals.map((m) => [m.key, m] as const)));
  let changed = 0;
  for (const [key, on] of want) {
    if (now.get(key)?.ordered === on) changed++; else failed.push(key);
  }
  if (lastErr && !changed) throw lastErr;
  return { days: fresh, changed, late: [...late], failed };
}
