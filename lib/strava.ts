// Strava.cz (VIS Plzeň): objednávání obědů ve školních jídelnách.
// Používá stejné rozhraní (https://app.strava.cz/api/...), jaké volá jejich webová aplikace. Pro jiné aplikace
// není oficiálně zdokumentované (popis podle komunitní knihovny https://github.com/jsem-nerad/strava-cz-python),
// proto je vše obalené v kontrolách.
// Přihlášení: číslo jídelny + jméno + heslo. Relace (sid) je krátká, proto se při každém čtení nebo změně
// přihlásí, udělá co je třeba a zase odhlásí. Heslo leží jen zašifrované na serveru (lib/secret-box).
// Strava.cz hlásí chyby stavem 555 a tělem {"state":"error","number":N,"message":"..."}.

const BASE = "https://app.strava.cz";
const TIMEOUT = 15000;
const LANG = "CZ";

export class StravaAuthError extends Error {}
export type StravaReason = "timeout" | "offline" | "blocked" | "server" | "changed" | "balance" | "other";
export class StravaError extends Error {
  reason: StravaReason;
  constructor(message: string, reason: StravaReason = "other") { super(message); this.reason = reason; }
}

/** Jedno jídlo v jídelníčku. `key` = den + druh (např. 2026-12-07:O1) přežije nové přihlášení, `veta` ne. */
export type Meal = {
  key: string; veta: string; date: string; kind: "soup" | "main" | "other"; code: string; label: string; name: string;
  price: number; ordered: boolean; canOrder: boolean; canCancel: boolean; allergens: string[];
};
/** Den jídelníčku. `off` = jídelna nevaří (prázdniny, svátek). */
export type Day = { date: string; off: boolean; meals: Meal[] };
export type Account = { name: string; canteen: string; balance: number | null; currency: string };

type Raw = Record<string, unknown>;

export class Session {
  private cookies = new Map<string, string>();
  sid = ""; s5url = ""; cislo = "";
  account: Account = { name: "", canteen: "", balance: null, currency: "Kč" };

  private headers(extra: Record<string, string> = {}) {
    const h: Record<string, string> = {
      // Strava.cz čeká požadavky jako z prohlížeče
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36",
      Accept: "*/*", "Accept-Language": "cs-CZ,cs;q=0.9,en;q=0.8",
      Origin: BASE, Referer: BASE + "/prihlasit-se?jidelna",
      ...extra,
    };
    if (this.cookies.size) h.Cookie = [...this.cookies].map(([k, v]) => k + "=" + v).join("; ");
    return h;
  }
  private keepCookies(r: Response) {
    const list = (r.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie?.() || [];
    for (const c of list) {
      const [pair] = c.split(";"); const i = pair.indexOf("=");
      if (i > 0) this.cookies.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
    }
  }
  private async send(url: string, init: RequestInit): Promise<Response> {
    try {
      const r = await fetch(url, { ...init, redirect: "follow", signal: AbortSignal.timeout(TIMEOUT), cache: "no-store" });
      this.keepCookies(r);
      return r;
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      const msg = e instanceof Error ? (e.message + " " + String((e as { cause?: { code?: string } }).cause?.code || "")) : String(e);
      throw new StravaError(url.replace(BASE, "") + ": " + msg.trim(), name === "TimeoutError" || name === "AbortError" ? "timeout" : "offline");
    }
  }

  /** Úvodní stránka jednou předem, ať rozhraní vidí relaci jako z prohlížeče. Chyba nevadí. */
  async prime() {
    try { await this.send(BASE + "/prihlasit-se?jidelna", { headers: this.headers({ Accept: "text/html" }) }); } catch { /* jen zahřátí */ }
  }

  async post(endpoint: string, payload: Raw): Promise<unknown> {
    const r = await this.send(BASE + "/api/" + endpoint, {
      method: "POST", headers: this.headers({ "Content-Type": "text/plain;charset=UTF-8" }), body: JSON.stringify(payload),
    });
    const text = await r.text();
    let j: unknown;
    try { j = JSON.parse(text); } catch {
      if (r.status === 403 || r.status === 429 || r.status === 451) throw new StravaError(endpoint + " http " + r.status, "blocked");
      throw new StravaError(endpoint + " http " + r.status + " " + text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 120),
        r.status >= 500 ? "server" : "changed");
    }
    const o = (j && typeof j === "object" ? j : {}) as Raw;
    if (String(o.state || "").toLowerCase() === "error") {
      const n = Number(o.number), msg = String(o.message || endpoint + " failed").slice(0, 200);
      if (n === 15 || n === 20) throw new StravaAuthError(msg);
      throw new StravaError(msg + (Number.isFinite(n) ? " (" + n + ")" : ""), n === 35 ? "balance" : "other");
    }
    if (r.status >= 400) throw new StravaError(endpoint + " http " + r.status + " " + String(o.message || "").slice(0, 120), r.status >= 500 ? "server" : "other");
    if (o && "konto" in o) this.account.balance = num(o.konto, this.account.balance);
    return j;
  }

  async login(cislo: string, jmeno: string, heslo: string) {
    await this.prime();
    const d = await this.post("login", { cislo, jmeno, heslo, zustatPrihlasen: true, environment: "W", lang: LANG }) as Raw;
    if (!d?.sid) throw new StravaError("login: no sid", "changed");
    const u = (d.uzivatel && typeof d.uzivatel === "object" ? d.uzivatel : {}) as Raw;
    this.sid = String(d.sid); this.s5url = String(d.s5url || ""); this.cislo = cislo;
    this.account = { name: String(u.jmeno || jmeno), canteen: String(u.nazevJidelny || ""), balance: num(u.konto, null), currency: String(u.mena || "Kč") };
  }

  async logout() {
    if (!this.sid) return;
    try { await this.post("logOut", { sid: this.sid, cislo: this.cislo, url: this.s5url, lang: LANG, ignoreCert: "false" }); } catch { /* relace stejně vyprší */ }
    this.sid = "";
  }

  /** Technický detail pro hledání chyb: co Strava.cz u každého jídla hlásí (bez jmen a cen). */
  async raw(): Promise<Raw[]> {
    const raw = await this.post("objednavky", {
      cislo: this.cislo, sid: this.sid, s5url: this.s5url, lang: LANG, konto: this.account.balance ?? 0, podminka: "", ignoreCert: false,
    }) as Raw;
    const out: Raw[] = [];
    for (const [tk, rows] of Object.entries(raw || {})) {
      if (!tk.startsWith("table") || !Array.isArray(rows)) continue;
      for (const r of rows as Raw[]) {
        const keep: Raw = {};
        for (const [k, v] of Object.entries(r || {})) {
          if (["nazev", "alergeny", "popis", "jmeno"].includes(k)) continue;
          if (v === null || v === "" || (typeof v === "object" && !Array.isArray(v) && !Object.keys(v as object).length)) continue;
          keep[k] = typeof v === "string" ? v.slice(0, 40) : v;
        }
        out.push(keep);
      }
    }
    return out;
  }

  async menu(): Promise<Day[]> {
    const raw = await this.post("objednavky", {
      cislo: this.cislo, sid: this.sid, s5url: this.s5url, lang: LANG, konto: this.account.balance ?? 0, podminka: "", ignoreCert: false,
    });
    return parseMenu(raw);
  }

  /** Zaškrtne nebo odškrtne jedno jídlo. Uloží se až přes save(). */
  stage(veta: string, on: boolean) {
    return this.post("pridejJidloS5", { cislo: this.cislo, sid: this.sid, url: this.s5url, veta, pocet: on ? "1" : "0", lang: LANG, ignoreCert: "false" });
  }
  save() { return this.post("saveOrders", { cislo: this.cislo, sid: this.sid, url: this.s5url, xml: null, lang: LANG, ignoreCert: "false" }); }
  /** Zahodí zaškrtnuté, ale neuložené změny. */
  reset() {
    return this.post("nactiVlastnostiPA", { sid: this.sid, url: this.s5url, cislo: this.cislo, ignoreCert: "false", lang: LANG,
      getText: true, checkVersion: true, resetTables: true, frontendFunction: "refreshInformations" });
  }
}

function num(v: unknown, dflt: number | null): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  const n = parseFloat(String(v ?? "").replace(",", ".").trim());
  return Number.isFinite(n) ? n : dflt;
}

// Datum přichází jako „07.12.2026“ (oddělovač se mezi verzemi liší)
function isoDate(s: string) {
  const m = /(\d{1,2})\D(\d{1,2})\D(\d{4})/.exec(s || "");
  if (!m) return "";
  return m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
}
// Nevyplněné místo v jídelníčku („Oběd 2“, prázdný název, název = druh) není skutečné jídlo
const GENERIC = /^\s*(ob[eě]d|pol[ée]vka|sva[čc]ina|ve[čc]e[řr]e|sn[íi]dan[ěe]|p[řr]esn[íi]d[áa]vka|lunch|soup|dinner)\b[\s\d]*(rad[\s\d]*)?$/i;
const placeholder = (name: string, label: string) => !name.trim() || name.trim().toLowerCase() === label.trim().toLowerCase() || GENERIC.test(name);

/** Odpověď `objednavky`: table0, table1, … = jeden den, v každém řádky jídel. */
export function parseMenu(raw: unknown): Day[] {
  if (!raw || typeof raw !== "object") throw new StravaError("objednavky: not an object", "changed");
  const days = new Map<string, Day>();
  for (const [tk, rows] of Object.entries(raw as Raw)) {
    if (!tk.startsWith("table") || !Array.isArray(rows)) continue;
    for (const r of rows as Raw[]) {
      if (!r || typeof r !== "object") continue;
      const date = isoDate(String(r.datum || ""));
      if (!date) continue;
      const lim = (r.omezeniObj && typeof r.omezeniObj === "object" ? r.omezeniObj : {}) as Raw;
      const d = days.get(date) || { date, off: false, meals: [] };
      days.set(date, d);
      if (String(lim.den || "").trim().toUpperCase() === "VP") { d.off = true; continue; }
      const name = String(r.nazev || "").trim(), label = String(r.druh_popis || "").trim();
      if (placeholder(name, label)) continue;
      const code = String(r.druh || "").trim().toUpperCase();
      const kind = code === "PO" || /pol[ée]vka|soup/i.test(label) ? "soup" : /^O\d+$/.test(code) || /ob[eě]d|lunch/i.test(label) ? "main" : "other";
      const allergens = Array.isArray(r.alergeny) ? (r.alergeny as unknown[]).map((a) => Array.isArray(a) ? String(a[0]) : String(a)).filter(Boolean) : [];
      d.meals.push({
        key: date + ":" + code, veta: String(r.veta ?? "").trim(), date, kind, code, label, name,
        price: num(r.cena, 0) || 0, ordered: (num(r.pocet, 0) || 0) >= 1,
        canOrder: !String(lim.obj || "").trim(), canCancel: !String(lim.zm || "").trim(), allergens,
      });
    }
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Přihlásí se, udělá `fn` a vždy se odhlásí. */
export async function withLogin<T>(cislo: string, jmeno: string, heslo: string, fn: (s: Session) => Promise<T>): Promise<{ result: T; account: Account }> {
  const s = new Session();
  await s.login(cislo, jmeno, heslo);
  try {
    const result = await fn(s);
    return { result, account: s.account };
  } finally {
    await s.logout();
  }
}

export type ChangeResult = { days: Day[]; changed: number; late: string[]; failed: string[] };

/**
 * Změní objednávky v jedné relaci:
 *  - cancel: dny, kdy se mají zrušit všechna objednaná jídla,
 *  - order: klíče jídel (den:druh) k objednání; jiný objednaný oběd téhož dne se tím vymění.
 * Vrátí čerstvý jídelníček, počet změněných jídel, dny po uzávěrce (late) a co se nepovedlo.
 */
export async function change(s: Session, cancel: string[], order: string[]): Promise<ChangeResult> {
  const days = await s.menu();
  const byKey = new Map(days.flatMap((d) => d.meals.map((m) => [m.key, m] as const)));
  const plan = new Map<string, { m: Meal; on: boolean }>();
  const late = new Set<string>(), failed: string[] = [];
  for (const date of cancel) {
    const d = days.find((x) => x.date === date);
    for (const m of d?.meals || []) {
      if (!m.ordered) continue;
      // Polévka bývá součástí oběda (nejde zrušit zvlášť): po uzávěrce se počítá jen oběd
      if (m.canCancel) plan.set(m.key, { m, on: false }); else if (m.kind !== "soup") late.add(date);
    }
  }
  for (const key of order) {
    const m = byKey.get(key);
    if (!m) { failed.push(key); continue; }
    if (m.ordered) continue;
    if (!m.canOrder) { late.add(m.date); continue; }
    // Jiný objednaný oběd téhož dne nejdřív odškrtnout (výměna Oběd 1 ↔ Oběd 2)
    const d = days.find((x) => x.date === m.date)!;
    let blocked = false;
    for (const o of d.meals) {
      if (o.ordered && o.kind === m.kind && o.key !== m.key) {
        if (o.canCancel) plan.set(o.key, { m: o, on: false }); else blocked = true;
      }
    }
    if (blocked) { late.add(m.date); continue; }
    plan.set(m.key, { m, on: true });
  }
  if (!plan.size) return { days, changed: 0, late: [...late], failed };
  // Odškrtnutí napřed, ať se při výměně dva obědy téhož dne nepotkají
  const steps = [...plan.values()].sort((a, b) => Number(a.on) - Number(b.on));
  try {
    for (const st of steps) await s.stage(st.m.veta, st.on);
  } catch (e) {
    await s.reset().catch(() => undefined);
    throw e;
  }
  let saveErr: unknown = null;
  try { await s.save(); } catch (e) { saveErr = e; }
  const fresh = await s.menu();
  const now = new Map(fresh.flatMap((d) => d.meals.map((m) => [m.key, m] as const)));
  let changed = 0;
  for (const st of steps) {
    if (now.get(st.m.key)?.ordered === st.on) changed++;
    else failed.push(st.m.key);
  }
  if (saveErr && !changed) throw saveErr;
  return { days: fresh, changed, late: [...late], failed };
}
