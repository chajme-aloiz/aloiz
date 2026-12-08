// Twigsee (aplikace pro mateřské školy): stejné rozhraní (https://api.twigsee.com/v2), jaké používá webová aplikace
// app.twigsee.com. Pro jiné aplikace není oficiálně zdokumentované (popis podle komunitní dokumentace
// https://github.com/VitisEK/TwigseeAPI a doplňku https://github.com/VitisEK/twigsee), proto je vše obalené v kontrolách.
// Twigsee má jednu adresu pro všechny školky: rodič zadá jen e-mail a heslo.
// Web Twigsee neposílá heslo, ale jeho otisk (SHA-1). Aloiz si uloží zašifrovaný jen ten otisk a přístupový klíč,
// aby se po vypršení klíče přihlásil sám (dlouhodobý obnovovací klíč Twigsee nedává). Samotné heslo se neukládá.
import { createHash } from "node:crypto";

const BASE = "https://api.twigsee.com";
const APP = "https://app.twigsee.com";
const TIMEOUT = 15000;
const HEADERS = {
  Accept: "application/json, text/plain, */*", Origin: APP, Referer: APP + "/",
  platform: "webapp", version: "2.4.8", "Content-Language": "cs", "Accept-Language": "cs-CZ,cs;q=0.9",
};

export class TwAuthError extends Error {}
/** Proč Twigsee nejde: stejné důvody jako u Školy OnLine. */
export type TwReason = "timeout" | "offline" | "blocked" | "server" | "changed" | "other";
export class TwError extends Error {
  reason: TwReason;
  constructor(message: string, reason: TwReason = "other") { super(message); this.reason = reason; }
}
/** Co Aloiz u Twigsee drží (zašifrovaně v token_enc): přístupový klíč a otisk hesla pro nové přihlášení. */
export type TwSecret = { token: string; hash: string };

const httpReason = (status: number): TwReason =>
  status === 403 || status === 451 || status === 429 ? "blocked" : status >= 500 ? "server" : "other";
const clean = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

/** Otisk hesla tak, jak ho posílá web Twigsee. */
export const passwordHash = (password: string) => createHash("sha1").update(password, "utf8").digest("hex");

async function call(url: string, init: RequestInit = {}): Promise<Response> {
  try {
    return await fetch(url, { ...init, headers: { ...HEADERS, ...(init.headers || {}) }, redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT), cache: "no-store" });
  } catch (e) {
    const name = e instanceof Error ? e.name : "";
    const msg = e instanceof Error ? (e.message + " " + String((e as { cause?: { code?: string } }).cause?.code || "")) : String(e);
    throw new TwError(url.replace(BASE, "") + ": " + msg.trim(), name === "TimeoutError" || name === "AbortError" ? "timeout" : "offline");
  }
}

export type TwUser = { userID?: string; displayName?: string; firstname?: string; surname?: string; email?: string; schoolID?: string[] };

/** Přihlášení e-mailem a otiskem hesla. Vrací nový přístupový klíč a uživatele. */
export async function login(email: string, hash: string): Promise<{ token: string; user: TwUser }> {
  const r = await call(BASE + "/v2/user/login", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: hash }),
  });
  const text = await r.text();
  let j: { authToken?: string; user?: TwUser; message?: string; title?: string } | null = null;
  try { j = JSON.parse(text); } catch { /* HTML stránka */ }
  // Špatný e-mail nebo heslo: 4xx s JSON chybou (kromě 429 = moc pokusů)
  if (r.status >= 400 && r.status < 500 && r.status !== 429 && j) throw new TwAuthError(String(j.message || j.title || r.status).slice(0, 160));
  if (!r.ok) throw new TwError("login http " + r.status + " " + clean(text).slice(0, 120), httpReason(r.status));
  if (!j || typeof j.authToken !== "string" || !j.authToken) throw new TwError("login: unexpected answer", "changed");
  return { token: j.authToken, user: j.user || {} };
}

/** Volání s klíčem. Když klíč vypršel (401), přihlásí se znovu otiskem hesla a s.token se vymění. */
async function api<T>(s: TwSecret & { email: string }, path: string, query: Record<string, string> = {}, retry = true): Promise<T> {
  const q = Object.keys(query).length ? "?" + new URLSearchParams(query).toString() : "";
  const r = await call(BASE + path + q, { headers: { Authorization: "Bearer " + s.token } });
  if (r.status === 401 || (r.status === 403 && retry)) {
    if (!retry) throw new TwAuthError("api " + r.status);
    s.token = (await login(s.email, s.hash)).token;
    return api<T>(s, path, query, false);
  }
  // Modul, který školka nemá zapnutý, vrací 403/404: bereme jako prázdný
  if (r.status === 403 || r.status === 404) return {} as T;
  if (!r.ok) throw new TwError(path + " http " + r.status + " " + clean(await r.text().catch(() => "")).slice(0, 140), httpReason(r.status));
  const text = await r.text();
  if (!text.trim()) return {} as T;
  try { return JSON.parse(text) as T; } catch { throw new TwError(path + ": not json", "changed"); }
}

export type TwConn = TwSecret & { email: string };
export type TwChild = { childID?: string; displayName?: string; firstname?: string; surname?: string; nickname?: string };
export type TwPost = {
  postID?: string; created?: string; title?: string; description?: string; descriptionRaw?: string | null;
  children?: { childID?: string }[]; photos?: unknown[]; files?: unknown[]; videos?: unknown[];
};
export type TwEvent = { eventID?: number | string; name?: string; description?: string; dateTimeFrom?: string; dateTimeTo?: string; type?: string };

export async function children(c: TwConn): Promise<{ id: string; name: string }[]> {
  const j = await api<{ children?: TwChild[] }>(c, "/v2/child", { includeArchived: "0" });
  return (Array.isArray(j.children) ? j.children : []).filter((k) => k?.childID).map((k) => ({
    id: String(k.childID), name: k.displayName || [k.firstname, k.surname].filter(Boolean).join(" ") || k.nickname || String(k.childID),
  }));
}

/** Příspěvky z nástěnky od daného dne (nejnovější napřed, nejvýš 3 stránky po 30). */
export async function posts(c: TwConn, since: string): Promise<TwPost[]> {
  const out: TwPost[] = [];
  for (let page = 1; page <= 3; page++) {
    const j = await api<{ posts?: TwPost[] }>(c, "/v2/post", { page: String(page), limit: "30" });
    const list = Array.isArray(j.posts) ? j.posts : [];
    out.push(...list);
    if (list.length < 30 || list.some((p) => (p.created || "").slice(0, 10) < since)) break;
  }
  return out.filter((p) => !p.created || p.created.slice(0, 10) >= since);
}

/** Akce z kalendáře školky v rozmezí dnů. */
export async function calendar(c: TwConn, from: string, to: string): Promise<TwEvent[]> {
  const j = await api<{ events?: TwEvent[] }>(c, "/v2/calendar",
    { dateFrom: from, dateTo: to, schoolID: "", classID: "", childID: "", userID: "", type: "" });
  return Array.isArray(j.events) ? j.events : [];
}
