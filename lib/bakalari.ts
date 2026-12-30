// Bakaláři: stejné rozhraní (API v3), jaké používá jejich mobilní aplikace Bakaláři OnLine.
// Není oficiálně zdokumentované pro jiné aplikace, proto je vše obalené v kontrolách a Aloiz se bez něj obejde.
// Heslo rodiče se posílá jen jednou při propojení. Uchovává se jen obnovovací klíč (refresh token),
// který se při každém použití vymění za nový a bez použití zhruba po měsíci vyprší.
import { isIP } from "node:net";

const CLIENT_ID = "ANDR";
const DIRECTORY = "https://sluzby.bakalari.cz/api/v1/municipality";
const TIMEOUT = 15000;

export class BakalariAuthError extends Error {}
/** Proč Bakaláři nejdou: timeout = škola neodpověděla včas, offline = server nejde najít ani spojit,
 *  blocked = škola požadavek odmítla (403, často blokuje servery mimo ČR), not_found = na adrese nejsou Bakaláři,
 *  server = chyba na straně školy (5xx), other = jiné. */
export type BkReason = "timeout" | "offline" | "blocked" | "not_found" | "server" | "other";
export class BakalariError extends Error {
  reason: BkReason;
  constructor(message: string, reason: BkReason = "other") { super(message); this.reason = reason; }
}
const UA = "Aloiz/1.0 (+https://aloiz.vercel.app)";
// Prohlížeč i mobilní aplikace posílají jazyk. Bez něj aspoň jedna škola (Bakaláři 3.52) vrací na všechno chybu 500.
const LANG = "cs-CZ,cs;q=0.9";

export type Tokens = { access: string; refresh: string; info?: string };

/** Adresa školy, jak ji vrací seznam škol (např. https://bakalari.skola.cz/bakaweb). Jen https a veřejná doména. */
export function normalizeSchoolUrl(input: string): string | null {
  let s = String(input || "").trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  let u: URL;
  try { u = new URL(s); } catch { return null; }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
  const host = u.hostname.toLowerCase();
  if (isIP(host) || !host.includes(".") || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return null;
  // Odříznout stránku, na kterou rodič zrovna koukal (login, next/dash.aspx …)
  let path = u.pathname.replace(/\/(login(\.aspx)?|next\/.*|dashboard.*|api\/.*)$/i, "").replace(/\/+$/, "");
  if (path.length > 120) path = path.slice(0, 120);
  return "https://" + host + path;
}

/** Přesměrování sledujeme sami (max. 3), jen na https a veřejnou doménu. POST zůstane POST (307/308)
 *  i u 301/302, protože školní servery tak často jen přidávají lomítko nebo mění doménu. */
async function call(url: string, init: RequestInit = {}): Promise<Response> {
  let cur = url;
  for (let i = 0; i < 4; i++) {
    let r: Response;
    try {
      r = await fetch(cur, { ...init, headers: { "User-Agent": UA, "Accept-Language": LANG, ...(init.headers || {}) }, redirect: "manual", signal: AbortSignal.timeout(TIMEOUT), cache: "no-store" });
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      const msg = e instanceof Error ? (e.message + " " + String((e as { cause?: { code?: string } }).cause?.code || "")) : String(e);
      throw new BakalariError(cur + ": " + msg.trim(), name === "TimeoutError" || name === "AbortError" ? "timeout" : "offline");
    }
    if (r.status < 300 || r.status >= 400 || !r.headers.get("location")) return r;
    const next = normalizeTarget(new URL(r.headers.get("location")!, cur).toString());
    if (!next) throw new BakalariError("redirect to " + r.headers.get("location"), "not_found");
    cur = next;
  }
  throw new BakalariError("too many redirects", "not_found");
}

function normalizeTarget(s: string): string | null {
  let u: URL;
  try { u = new URL(s); } catch { return null; }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
  const host = u.hostname.toLowerCase();
  if (isIP(host) || !host.includes(".") || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return null;
  return u.toString();
}

function httpReason(status: number): BkReason {
  if (status === 403 || status === 451) return "blocked";
  if (status === 404 || status === 405) return "not_found";
  if (status >= 500) return "server";
  return "other";
}

async function tokenRequest(base: string, form: Record<string, string>): Promise<Tokens> {
  const r = await call(base + "/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({ client_id: CLIENT_ID, ...form }).toString(),
  });
  const text = await r.text();
  let j: { access_token?: string; refresh_token?: string; error?: string } | null = null;
  try { j = JSON.parse(text); } catch { /* HTML stránka = na adrese nejsou Bakaláři API */ }
  // Špatné jméno, heslo nebo propadlý klíč: 400/401 s JSON chybou (invalid_grant)
  if ((r.status === 400 || r.status === 401) && j) throw new BakalariAuthError(text.slice(0, 200));
  if (!r.ok) throw new BakalariError("login http " + r.status, httpReason(r.status));
  if (!j) throw new BakalariError("login: not json", "not_found");
  if (!j.access_token || !j.refresh_token) throw new BakalariError("login: no token", "other");
  // Neutajné údaje z odpovědi (verze API, rozsah) pro diagnostiku
  const jj = j as Record<string, unknown>;
  const info = ["v" + String(jj["bak:ApiVersion"] ?? "?"), "scope=" + String(jj.scope ?? "-"), "type=" + String(jj.token_type ?? "-")].join(" ");
  return { access: j.access_token, refresh: j.refresh_token, info };
}

/** Přihlášení. Když na zadané adrese Bakaláři nejsou (rodič třeba vynechal /bakaweb nebo ho přidal navíc),
 *  zkusí se i ta druhá varianta. Vrací i adresu, na které přihlášení prošlo. */
export async function login(base: string, username: string, password: string): Promise<Tokens & { base: string }> {
  const alt = /\/bakaweb$/i.test(base) ? base.replace(/\/bakaweb$/i, "") : base + "/bakaweb";
  try {
    return { ...(await tokenRequest(base, { grant_type: "password", username, password })), base };
  } catch (e) {
    if (!(e instanceof BakalariError) || e.reason !== "not_found" || !alt.startsWith("https://")) throw e;
    try {
      return { ...(await tokenRequest(alt, { grant_type: "password", username, password })), base: alt };
    } catch (e2) {
      if (e2 instanceof BakalariAuthError) throw e2;
      throw e; // původní chyba je pro rodiče srozumitelnější
    }
  }
}

export const refresh = (base: string, refreshToken: string) =>
  tokenRequest(base, { grant_type: "refresh_token", refresh_token: refreshToken });

async function api<T>(base: string, access: string, path: string, init: { method?: string; query?: Record<string, string>; form?: Record<string, string> } = {}): Promise<T> {
  const q = init.query ? "?" + new URLSearchParams(init.query).toString() : "";
  const send = (mobile: boolean) => call(base + "/api/3" + path + q, {
    method: init.method || "GET",
    headers: {
      Authorization: "Bearer " + access, Accept: "application/json",
      // Druhý pokus jako oficiální mobilní aplikace: Content-Type u každého požadavku a její User-Agent
      ...(init.form || mobile ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      ...(mobile ? { "User-Agent": "okhttp/4.12.0" } : {}),
    },
    body: init.form ? new URLSearchParams(init.form).toString() : undefined,
  });
  let r = await send(false);
  if (r.status >= 500) r = await send(true);
  if (r.status === 401) throw new BakalariAuthError("api 401");
  // Modul, který škola nemá zapnutý (např. akce), vrací 403/404: bereme jako prázdný
  if (r.status === 403 || r.status === 404) return {} as T;
  if (!r.ok) {
    // Text chyby od školy pomůže zjistit příčinu (bez HTML, zkráceně)
    const why = (await r.text().catch(() => "")).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
    throw new BakalariError(path + " http " + r.status + (why ? " (" + why + ")" : ""), httpReason(r.status));
  }
  return (await r.json()) as T;
}

type Named = { Id?: string; Abbrev?: string; Name?: string };
export type BkUser = { FullName?: string; UserType?: string; Class?: Named; Students?: { FullName?: string; Class?: Named }[]; SchoolOrganizationName?: string };
export type BkMessage = { Id: string; Title?: string; Text?: string; SentDate?: string; Sender?: Named; Attachments?: unknown[] };
export type BkHomework = { ID: string; DateStart?: string; DateEnd?: string; Content?: string; Notice?: string; Done?: boolean; Closed?: boolean; Finished?: boolean; Hour?: number; Subject?: Named };
export type BkEvent = { Id: string; Title?: string; Description?: string; Note?: string; EventType?: Named; DateChanged?: string;
  Times?: { WholeDay?: boolean; StartTime?: string; EndTime?: string }[] };

export const user = (base: string, access: string) => api<BkUser>(base, access, "/user");

export async function messages(base: string, access: string, since: string) {
  let j: { Messages?: BkMessage[] };
  try {
    j = await api<{ Messages?: BkMessage[] }>(base, access, "/komens/messages/received", { method: "POST", form: { dateFrom: since } });
  } catch (e) {
    // Některé verze Bakalářů parametr dateFrom neznají: zkusit bez něj (starší zprávy pak odfiltruje „už viděno“)
    if (e instanceof BakalariAuthError) throw e;
    j = await api<{ Messages?: BkMessage[] }>(base, access, "/komens/messages/received", { method: "POST", form: {} });
  }
  return Array.isArray(j.Messages) ? j.Messages : [];
}

export async function homeworks(base: string, access: string, from: string, to: string) {
  const j = await api<{ Homeworks?: BkHomework[] }>(base, access, "/homeworks", { query: { from, to } });
  return Array.isArray(j.Homeworks) ? j.Homeworks : [];
}

export async function events(base: string, access: string, from: string) {
  const j = await api<{ Events?: BkEvent[] }>(base, access, "/events/my", { query: { from } });
  return Array.isArray(j.Events) ? j.Events : [];
}

/** Veřejný seznam škol s Bakaláři podle obce (hledá i začátek názvu, „Brno“ najde i „Brno - Bystrc“). */
export async function findSchools(town: string): Promise<{ name: string; url: string; town: string }[]> {
  const name = town.trim().slice(0, 60);
  if (name.length < 2) return [];
  const r = await call(DIRECTORY + "/" + encodeURIComponent(name), { headers: { Accept: "application/json" } });
  if (r.status === 404) return [];
  if (!r.ok) throw new BakalariError("directory http " + r.status, httpReason(r.status));
  const j = await r.json();
  const towns = (Array.isArray(j) ? j : [j]) as { name?: string; schools?: { name?: string; schoolUrl?: string }[] }[];
  const out: { name: string; url: string; town: string }[] = [];
  for (const tw of towns) for (const s of tw?.schools || []) {
    const url = normalizeSchoolUrl(s?.schoolUrl || "");
    if (url && s?.name) out.push({ name: s.name, url, town: tw.name || name });
  }
  return out.slice(0, 200);
}

/** Text zprávy Komens je HTML; pro AI stačí čistý text. */
export function htmlToText(html: string) {
  return String(html || "")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<img[^>]*>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|tr|h\d)>/gi, "\n").replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Diagnostika, když škola na všechno vrací chybu: zkusí pár variant a vrátí krátký přehled stavů (bez tajných údajů). */
export async function diagnose(base: string, access: string): Promise<string> {
  const out: string[] = [];
  const st = async (label: string, url: string, headers: Record<string, string>) => {
    try {
      const r = await fetch(url, { headers, redirect: "follow", signal: AbortSignal.timeout(8000), cache: "no-store" });
      const t = (await r.text().catch(() => "")).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
      out.push(label + "=" + r.status + (r.ok ? "" : t ? "(" + t + ")" : ""));
    } catch (e) { out.push(label + "=ERR(" + (e instanceof Error ? e.name : "?") + ")"); }
  };
  const auth = { Authorization: "Bearer " + access };
  await st("api", base + "/api", { Accept: "application/json" });
  await st("apiLang", base + "/api", { Accept: "application/json", "Accept-Language": LANG });
  await st("apiXml", base + "/api", { Accept: "application/xml" });
  await st("apiBrowser", base + "/api", { Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": LANG,
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36" });
  await st("userLang", base + "/api/3/user", { ...auth, Accept: "application/json", "Accept-Language": LANG });
  await st("user", base + "/api/3/user", { ...auth, Accept: "application/json" });
  await st("userPlain", base + "/api/3/user", auth);
  await st("userForm", base + "/api/3/user", { ...auth, "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "okhttp/4.12.0" });
  const root = new URL(base).origin;
  if (root !== base) await st("rootUser", root + "/api/3/user", { ...auth, Accept: "application/json" });
  else await st("bakawebUser", base + "/bakaweb/api/3/user", { ...auth, Accept: "application/json" });
  await st("marks", base + "/api/3/marks", { ...auth, Accept: "application/json" });
  return out.join(" ");
}

// ---------- rozvrh (modul Rozvrh) ----------
type BkAtom = { HourId?: number | string; SubjectId?: string | null; TeacherId?: string | null; CycleIds?: string[] | null;
  Change?: { ChangeSubject?: string | null; ChangeType?: string | null; Description?: string | null; TypeName?: string | null } | null };
type BkTable = {
  Hours?: { Id?: number | string; Caption?: string; BeginTime?: string; EndTime?: string }[];
  Days?: { Atoms?: BkAtom[]; DayOfWeek?: number; Date?: string; DayDescription?: string; DayType?: string }[];
  Subjects?: Named[]; Teachers?: Named[]; Cycles?: Named[];
};
export type TtLesson = { n: string; from: string; to: string; s: string; a?: string; t: string; c: string; i: string };
export type TtDays = Record<string, { l: TtLesson[]; o?: string }>;
export type TtTable = { hours: { n: string; from: string; to: string }[]; lessons: { d: number; n: string; s: string; a?: string; t: string; w: number }[] };

const key = (x: unknown) => String(x ?? "").trim();
const names = (l?: Named[]) => new Map((l || []).map((x) => [key(x.Id), x]));
/** Volné dny podle Bakalářů; ostatní druhy (WorkDay, Weekend, Undefined) volno neznamenají */
const FREE_DAY = /celebration|holiday|directorday/i;

/** Skutečné dny jednoho týdne: suplování, odpadlé hodiny, volno. Změna jen učebny se neukazuje, učebny rozvrh nemá. */
export function parseWeek(j: BkTable): TtDays {
  const hours = new Map((j.Hours || []).map((h) => [key(h.Id), h]));
  const subj = names(j.Subjects), teach = names(j.Teachers), out: TtDays = {};
  for (const d of j.Days || []) {
    const date = String(d.Date || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    if (FREE_DAY.test(d.DayType || "")) { out[date] = { l: [], o: (d.DayDescription || "").trim().slice(0, 80) || "-" }; continue; }
    const l = (d.Atoms || []).map((a): TtLesson | null => {
      const h = hours.get(key(a.HourId)), ch = a.Change && !/room/i.test(a.Change.ChangeType || "") ? a.Change : null, s = subj.get(key(a.SubjectId));
      const gone = !!ch && /cancel|remov/i.test(ch.ChangeType || "");
      const info = (ch?.Description || ch?.TypeName || "").replace(/\s+/g, " ").trim().slice(0, 160);
      const name = (s?.Name || s?.Abbrev || ch?.ChangeSubject || ch?.TypeName || "").trim();
      if (!h || (!name && !info)) return null;
      return { n: key(h.Caption), from: pad(h.BeginTime), to: pad(h.EndTime), s: (name || info).slice(0, 80), a: (s?.Abbrev || "").trim().slice(0, 12),
        t: (teach.get(key(a.TeacherId))?.Name || "").trim().slice(0, 60), c: gone ? "x" : ch ? "c" : "", i: info };
    }).filter((x): x is TtLesson => !!x);
    if (l.length) out[date] = { l };
  }
  return out;
}
const pad = (t?: string) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || "").trim()); return m ? m[1].padStart(2, "0") + ":" + m[2] : ""; };

/** Stálý rozvrh, i s lichým a sudým týdnem. */
export function parsePermanent(j: BkTable): TtTable {
  const hours = new Map((j.Hours || []).map((h) => [key(h.Id), h]));
  const subj = names(j.Subjects), teach = names(j.Teachers), cyc = names(j.Cycles);
  const used = new Set<string>(), lessons: TtTable["lessons"] = [];
  for (const d of j.Days || []) for (const a of d.Atoms || []) {
    const h = hours.get(key(a.HourId)), s = subj.get(key(a.SubjectId));
    if (!h || !s) continue;
    const kinds = (a.CycleIds || []).map((id) => { const c = cyc.get(key(id)), n = ((c?.Name || c?.Abbrev || "").trim().toLowerCase()); return /^l/.test(n) ? 1 : /^s/.test(n) ? 2 : 0; });
    used.add(key(a.HourId));
    lessons.push({ d: Number(d.DayOfWeek) || 0, n: key(h.Caption), s: (s.Name || s.Abbrev || "").trim(), a: (s.Abbrev || "").trim(),
      t: (teach.get(key(a.TeacherId))?.Name || "").trim(), w: kinds.length === 1 ? kinds[0] : 0 });
  }
  return { hours: (j.Hours || []).filter((h) => used.has(key(h.Id))).map((h) => ({ n: key(h.Caption), from: pad(h.BeginTime), to: pad(h.EndTime) })), lessons };
}

/** Rozvrh na tento a příští týden a stálý rozvrh. mondays = pondělí týdnů, které se mají stáhnout. */
export async function timetable(base: string, access: string, mondays: string[]): Promise<{ days: TtDays; table: TtTable | null }> {
  const days: TtDays = {};
  for (const m of mondays) Object.assign(days, parseWeek(await api<BkTable>(base, access, "/timetable/actual", { query: { date: m } })));
  const perm = await api<BkTable>(base, access, "/timetable/permanent").catch((e) => { if (e instanceof BakalariAuthError) throw e; return null; });
  return { days, table: perm ? parsePermanent(perm) : null };
}

/** Písemka nebo domácí úkol u hodiny (lib/timetable.js, cleanWork) */
export type TtWork = { id: string; k: "test" | "hw"; d: string; s: string; a?: string; n?: string; x: string };
/** Nesplněné domácí úkoly podle dne odevzdání. Písemky Bakaláři v rozhraní pro aplikace nemají. */
export const parseHomeworks = (list: BkHomework[]): TtWork[] => list.filter((h) => h.ID && !h.Done && !h.Finished).map((h) => ({
  id: "bk:" + h.ID, k: "hw", d: String(h.DateEnd || "").slice(0, 10), s: (h.Subject?.Name || h.Subject?.Abbrev || "").trim(), a: (h.Subject?.Abbrev || "").trim(),
  x: htmlToText(h.Content || "").replace(/\s+/g, " ").trim().slice(0, 300) }));
