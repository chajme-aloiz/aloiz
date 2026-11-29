// Bakaláři: stejné rozhraní (API v3), jaké používá jejich mobilní aplikace Bakaláři OnLine.
// Není oficiálně zdokumentované pro jiné aplikace, proto je vše obalené v kontrolách a Aloiz se bez něj obejde.
// Heslo rodiče se posílá jen jednou při propojení. Uchovává se jen obnovovací klíč (refresh token),
// který se při každém použití vymění za nový a bez použití zhruba po měsíci vyprší.
import { isIP } from "node:net";

const CLIENT_ID = "ANDR";
const DIRECTORY = "https://sluzby.bakalari.cz/api/v1/municipality";
const TIMEOUT = 15000;

export class BakalariAuthError extends Error {}
export class BakalariError extends Error {}

export type Tokens = { access: string; refresh: string };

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

async function call(url: string, init: RequestInit = {}) {
  return fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(TIMEOUT), cache: "no-store" });
}

async function tokenRequest(base: string, form: Record<string, string>): Promise<Tokens> {
  let r: Response;
  try {
    r = await call(base + "/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({ client_id: CLIENT_ID, ...form }).toString(),
    });
  } catch (e) {
    throw new BakalariError("unreachable: " + (e instanceof Error ? e.message : String(e)));
  }
  const text = await r.text();
  // Špatné jméno, heslo nebo propadlý klíč: 400 s chybou invalid_grant
  if (r.status === 400 || r.status === 401) throw new BakalariAuthError(text.slice(0, 200));
  if (!r.ok) throw new BakalariError("login http " + r.status);
  let j: { access_token?: string; refresh_token?: string };
  try { j = JSON.parse(text); } catch { throw new BakalariError("login: not json"); }
  if (!j.access_token || !j.refresh_token) throw new BakalariError("login: no token");
  return { access: j.access_token, refresh: j.refresh_token };
}

export const login = (base: string, username: string, password: string) =>
  tokenRequest(base, { grant_type: "password", username, password });

export const refresh = (base: string, refreshToken: string) =>
  tokenRequest(base, { grant_type: "refresh_token", refresh_token: refreshToken });

async function api<T>(base: string, access: string, path: string, init: { method?: string; query?: Record<string, string>; form?: Record<string, string> } = {}): Promise<T> {
  const q = init.query ? "?" + new URLSearchParams(init.query).toString() : "";
  const r = await call(base + "/api/3" + path + q, {
    method: init.method || "GET",
    headers: {
      Authorization: "Bearer " + access, Accept: "application/json",
      ...(init.form ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body: init.form ? new URLSearchParams(init.form).toString() : undefined,
  });
  if (r.status === 401) throw new BakalariAuthError("api 401");
  // Modul, který škola nemá zapnutý (např. akce), vrací 403/404: bereme jako prázdný
  if (r.status === 403 || r.status === 404) return {} as T;
  if (!r.ok) throw new BakalariError(path + " http " + r.status);
  return (await r.json()) as T;
}

type Named = { Id?: string; Abbrev?: string; Name?: string };
export type BkUser = { FullName?: string; UserType?: string; Class?: Named; Students?: { FullName?: string; Class?: Named }[]; SchoolOrganizationName?: string };
export type BkMessage = { Id: string; Title?: string; Text?: string; SentDate?: string; Sender?: Named; Attachments?: unknown[] };
export type BkHomework = { ID: string; DateStart?: string; DateEnd?: string; Content?: string; Notice?: string; Done?: boolean; Closed?: boolean; Finished?: boolean; Subject?: Named };
export type BkEvent = { Id: string; Title?: string; Description?: string; Note?: string; EventType?: Named; DateChanged?: string;
  Times?: { WholeDay?: boolean; StartTime?: string; EndTime?: string }[] };

export const user = (base: string, access: string) => api<BkUser>(base, access, "/user");

export async function messages(base: string, access: string, since: string) {
  const j = await api<{ Messages?: BkMessage[] }>(base, access, "/komens/messages/received", { method: "POST", form: { dateFrom: since } });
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
  if (!r.ok) throw new BakalariError("directory http " + r.status);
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
