// Škola OnLine (BAKALÁŘI software): stejné rozhraní (SOL API, https://aplikace.skolaonline.cz/solapi), jaké používá
// jejich mobilní aplikace Škola OnLine. Pro jiné aplikace není oficiálně zdokumentované (popis podle komunitních
// knihoven, např. https://github.com/capyplivl/skolaonline-python), proto je vše obalené v kontrolách.
// Na rozdíl od Bakalářů má Škola OnLine jednu společnou adresu pro všechny školy: rodič zadá jen jméno a heslo.
// Heslo se posílá jen jednou při propojení. Uchovává se jen obnovovací klíč (refresh token), který se při použití
// vymění za nový. Přístupový klíč platí asi 15–30 minut.

import type { TtDays } from "@/lib/bakalari";

const BASE = "https://aplikace.skolaonline.cz/solapi";
const CLIENT_ID = "test_client"; // tak se hlásí oficiální mobilní aplikace
const SCOPE = "openid offline_access profile sol_api";
const TIMEOUT = 15000;
const UA = "Aloiz/1.0 (+https://aloiz.vercel.app)";

export class SolAuthError extends Error {}
/** Proč Škola OnLine nejde: timeout/offline/blocked/server jako u Bakalářů, changed = odpověď má jiný tvar, než čekáme. */
export type SolReason = "timeout" | "offline" | "blocked" | "server" | "changed" | "other";
export class SolError extends Error {
  reason: SolReason;
  constructor(message: string, reason: SolReason = "other") { super(message); this.reason = reason; }
}
export type Tokens = { access: string; refresh: string };

function httpReason(status: number): SolReason {
  if (status === 403 || status === 451 || status === 429) return "blocked";
  if (status >= 500) return "server";
  return "other";
}

async function call(url: string, init: RequestInit = {}): Promise<Response> {
  try {
    return await fetch(url, { ...init, headers: { "User-Agent": UA, "Accept-Language": "cs-CZ,cs;q=0.9", Accept: "application/json", ...(init.headers || {}) },
      redirect: "follow", signal: AbortSignal.timeout(TIMEOUT), cache: "no-store" });
  } catch (e) {
    const name = e instanceof Error ? e.name : "";
    const msg = e instanceof Error ? (e.message + " " + String((e as { cause?: { code?: string } }).cause?.code || "")) : String(e);
    throw new SolError(url.replace(BASE, "") + ": " + msg.trim(), name === "TimeoutError" || name === "AbortError" ? "timeout" : "offline");
  }
}

async function tokenRequest(form: Record<string, string>, keep?: string): Promise<Tokens> {
  const r = await call(BASE + "/api/connect/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CLIENT_ID, ...form }).toString(),
  });
  const text = await r.text();
  let j: { access_token?: string; refresh_token?: string; error?: string; error_description?: string } | null = null;
  try { j = JSON.parse(text); } catch { /* HTML stránka */ }
  // Špatné jméno, heslo nebo propadlý klíč: 400/401 s JSON chybou (invalid_grant)
  if ((r.status === 400 || r.status === 401) && j) throw new SolAuthError(String(j.error || "") + " " + String(j.error_description || "").slice(0, 160));
  if (!r.ok) throw new SolError("token http " + r.status + " " + text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 120), httpReason(r.status));
  if (!j || !j.access_token) throw new SolError("token: unexpected answer", "changed");
  // Při obnově server nový obnovovací klíč poslat nemusí: pak platí dál ten starý
  const next = j.refresh_token || keep;
  if (!next) throw new SolError("token: no refresh token", "changed");
  return { access: j.access_token, refresh: next };
}

export const login = (username: string, password: string) =>
  tokenRequest({ grant_type: "password", username, password, scope: SCOPE });

export const refresh = (refreshToken: string) =>
  tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken }, refreshToken);

async function api<T>(access: string, path: string, query: Record<string, string> = {}): Promise<T> {
  const q = Object.keys(query).length ? "?" + new URLSearchParams(query).toString() : "";
  const r = await call(BASE + "/api/v1" + path + q, { headers: { Authorization: "Bearer " + access, "app-lang": "cs" } });
  if (r.status === 401) throw new SolAuthError("api 401");
  // Modul, který škola nemá zapnutý, vrací 403/404: bereme jako prázdný
  if (r.status === 403 || r.status === 404) return {} as T;
  if (!r.ok) {
    const why = (await r.text().catch(() => "")).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
    throw new SolError(path + " http " + r.status + (why ? " (" + why + ")" : ""), httpReason(r.status));
  }
  const text = await r.text();
  if (!text.trim()) return {} as T;
  try { return JSON.parse(text) as T; } catch { throw new SolError(path + ": not json", "changed"); }
}

type Named = { id?: string; abbrev?: string; name?: string; displayName?: string; description?: string };
export type SolChild = { id?: string; displayName?: string; firstName?: string; lastName?: string; className?: string };
export type SolUser = {
  personID?: string; fullName?: string; userType?: string; schoolOrganizationName?: string;
  class?: Named; children?: SolChild[];
};
export type SolMessage = {
  id?: string; title?: string; text?: string; sentDate?: string; read?: boolean;
  sender?: { name?: string; detailName?: string }; attachments?: unknown[]; voteOptions?: string[] | null;
};
export type SolHour = {
  scheduledHourId?: string; beginTime?: string; endTime?: string; hourType?: Named; hourKind?: Named;
  subject?: Named; rooms?: Named[]; title?: string; description?: string;
  teachers?: Named[]; lessonIdFrom?: string | number; detailHours?: { name?: string }[];
};
/** Školní akce z rozvrhu, už spojená z jednotlivých hodin do jednoho bloku za den. */
export type SolEvent = { key: string; student: string; date: string; from: string; to: string; title: string; kind: string; text: string };

export const user = (access: string) => api<SolUser>(access, "/user");

/** Žáci, jejichž data účet vidí: rodič má děti v children, žák je sám sebou. */
export function students(me: SolUser): { id: string; name: string }[] {
  const kids = (me.children || []).filter((c) => c?.id).map((c) => ({
    id: String(c.id), name: (c.displayName || [c.firstName, c.lastName].filter(Boolean).join(" ") || String(c.id)) + (c.className ? " (" + c.className + ")" : ""),
  }));
  if (kids.length) return kids;
  if (me.userType === "parent" || !me.personID) return [];
  return [{ id: String(me.personID), name: (me.fullName || "") + (me.class?.abbrev ? " (" + me.class.abbrev + ")" : "") }];
}

/** Přijaté zprávy od daného dne (nejnovější napřed, nejvýš 3 stránky po 50). */
export async function messages(access: string, since: string): Promise<SolMessage[]> {
  const out: SolMessage[] = [];
  for (let page = 1; page <= 3; page++) {
    const j = await api<{ messages?: SolMessage[] }>(access, "/messages/received", {
      DateFrom: since + "T00:00:00", "Pagination.PageNumber": String(page), "Pagination.PageSize": "50",
    });
    const list = Array.isArray(j.messages) ? j.messages : [];
    out.push(...list);
    if (list.length < 50) break;
  }
  return out;
}

const day = (s?: string) => (s || "").slice(0, 10);
const hm = (s?: string) => (s || "").slice(11, 16);
const addDays = (iso: string, n: number) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// Školní akce mají v rozvrhu typ hodiny např. SKOLNI_AKCE (popis „Školní akce“), druh např. S_NAHRADOU_SKOL_AKCE.
const isEvent = (h: SolHour) => /AKCE/i.test(String(h.hourType?.id || "")) || /AKCE/i.test(String(h.hourKind?.id || ""));

/** Školní akce z rozvrhu žáka na `weeks` týdnů dopředu (po dvou týdnech, ať odpověď není moc velká).
 *  Akce přes víc hodin je v rozvrhu jako víc hodin: spojí se do jednoho bloku za den. */
export async function events(access: string, student: { id: string; name: string }, today: string, weeks = 6): Promise<SolEvent[]> {
  const blocks = new Map<string, SolEvent>();
  for (let w = 0; w < weeks; w += 2) {
    const from = addDays(today, w * 7), to = addDays(today, w * 7 + 13);
    let j: { days?: { date?: string; schedules?: SolHour[] }[] };
    try {
      j = await api(access, "/timeTable", { StudentId: student.id, DateFrom: from + "T00:00:00", DateTo: to + "T23:59:59" });
    } catch (e) {
      if (e instanceof SolAuthError || w === 0) throw e;
      break; // vzdálenější týdny rozvrh ještě nemusí mít
    }
    for (const d of j.days || []) {
      for (const h of d.schedules || []) {
        if (!isEvent(h)) continue;
        const date = day(h.beginTime) || day(d.date);
        const title = (h.title || h.subject?.name || h.hourType?.description || "Školní akce").trim();
        const kind = [h.hourKind?.name, h.hourKind?.description].filter(Boolean).join(", ");
        const id = date + "|" + title;
        const b = blocks.get(id);
        if (b) {
          if (hm(h.beginTime) && hm(h.beginTime) < b.from) b.from = hm(h.beginTime);
          if (hm(h.endTime) > b.to) b.to = hm(h.endTime);
          continue;
        }
        blocks.set(id, { key: "", student: student.name, date, from: hm(h.beginTime), to: hm(h.endTime), title, kind,
          text: String(h.description || "").slice(0, 1500) });
      }
    }
  }
  // Klíč obsahuje čas: když škola akci přesune nebo prodlouží, načte se znovu
  return [...blocks.values()].map((b) => ({ ...b, key: "so:" + student.id + ":" + b.date + ":" + b.from + "-" + b.to + ":" + b.title.slice(0, 60) }));
}

// ---------- rozvrh (modul Rozvrh) ----------
/** Skutečné dny rozvrhu z odpovědi /timeTable. Přesné kódy typů hodin nejsou zdokumentované, proto se poznávají podle slov. */
export function parseTimetable(days: { date?: string; schedules?: SolHour[] }[]): TtDays {
  const out: TtDays = {};
  for (const d of days) for (const h of d.schedules || []) {
    const date = day(h.beginTime) || day(d.date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !hm(h.beginTime) || !hm(h.endTime)) continue;
    const kind = [h.hourType?.id, h.hourType?.description, h.hourKind?.id, h.hourKind?.description].filter(Boolean).join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const gone = /ODPAD|ZRUS/i.test(kind), changed = isEvent(h) || /SUPL|PRESUN|ZMEN|SPOJ/i.test(kind);
    const s = (isEvent(h) ? h.title || h.subject?.name : h.subject?.name || h.title || h.subject?.abbrev || h.hourType?.description || "")?.trim() || "";
    if (!s) continue;
    // Číslo hodiny jen když ho odpověď opravdu má, nehádat ho z pořadí
    const n = [h.detailHours?.[0]?.name, h.lessonIdFrom].map((x) => /^\d{1,2}(?=\D|$)/.exec(String(x ?? "").trim())?.[0] || "").find(Boolean) || "";
    (out[date] ||= { l: [] }).l.push({ n, from: hm(h.beginTime), to: hm(h.endTime), s: s.slice(0, 80), r: (h.rooms || []).map((r) => r.abbrev || r.name || "").filter(Boolean).join(", ").slice(0, 30),
      t: (h.teachers || []).map((x) => x.displayName || x.name || "").filter(Boolean).join(", ").slice(0, 60), c: gone ? "x" : changed ? "c" : "",
      i: gone || changed ? [h.hourType?.description, h.description].filter(Boolean).join(": ").replace(/\s+/g, " ").slice(0, 160) : "" });
  }
  return out;
}
/** Rozvrh žáka na dva týdny od pondělí `from`. */
export async function timetable(access: string, studentId: string, from: string): Promise<TtDays> {
  const j = await api<{ days?: { date?: string; schedules?: SolHour[] }[] }>(access, "/timeTable", { StudentId: studentId, DateFrom: from + "T00:00:00", DateTo: addDays(from, 13) + "T23:59:59" });
  return parseTimetable(j.days || []);
}
