// Semafor připojení: jak se daří neoficiálním připojením (školní systémy a jídelny).
// Nic se kvůli tomu nestahuje navíc: zapisuje se jen výsledek běžných stažení (plánovač každé 4 h, tlačítko
// „Stáhnout teď“, otevření Obědů). Sloupce last_try / last_ok / fail_kind v school_links přidává
// supabase/zdravi-pripojeni.sql; dokud není spuštěné, zápis se tiše přeskočí a semafor bere last_sync.
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendToUser, pushConfigured } from "@/lib/push";
import { normLang } from "@/lib/i18n-server";
import { dictText } from "@/lib/i18n-dict";
import { BakalariAuthError } from "@/lib/bakalari";
import { EduPageAuthError } from "@/lib/edupage";
import { SolAuthError } from "@/lib/skolaonline";
import { TwAuthError } from "@/lib/twigsee";
import { StravaAuthError } from "@/lib/strava";

/** Druh chyby: login = neplatí heslo jednoho účtu (řeší rodič), down = systém neodpovídá / je zablokovaný,
 *  changed = systém změnil odpovědi (je potřeba upravit Aloize), part = stáhla se jen část, other = jiná chyba. */
export type FailKind = "login" | "down" | "changed" | "part" | "other";

export const SYSTEMS: { id: string; name: string; lunch?: boolean }[] = [
  { id: "bakalari", name: "Bakaláři" },
  { id: "edupage", name: "EduPage" },
  { id: "skolaonline", name: "Škola OnLine" },
  { id: "twigsee", name: "Twigsee" },
  { id: "strava", name: "Strava.cz", lunch: true },
  { id: "icanteen", name: "iCanteen", lunch: true },
  { id: "webkredit", name: "MobilKredit", lunch: true },
];
export const sysName = (id: string) => SYSTEMS.find((s) => s.id === id)?.name || id;

/** Roztřídí chybu z knihoven lib/bakalari, edupage, skolaonline, twigsee, strava, icanteen, webkredit. */
export function kindOf(e: unknown): FailKind {
  if (e instanceof BakalariAuthError || e instanceof EduPageAuthError || e instanceof SolAuthError || e instanceof TwAuthError
    || e instanceof StravaAuthError) return "login";
  const reason = (e as { reason?: string } | null)?.reason || "";
  if (["timeout", "offline", "server", "blocked"].includes(reason)) return "down";
  if (["changed", "not_found"].includes(reason)) return "changed";
  const msg = e instanceof Error ? e.message : String(e);
  if (/timeout|ECONN|ENOTFOUND|fetch failed|UND_ERR|http 5\d\d/i.test(msg)) return "down";
  if (/not json|unexpected answer|no items/i.test(msg)) return "changed";
  return "other";
}

type Db = SupabaseClient;

/** Zapíše výsledek stažení (kind = null znamená úspěch). Chyba zápisu nevadí (nespuštěné SQL). */
export async function noteHealth(db: Db, linkId: string, kind: FailKind | null) {
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { last_try: now, fail_kind: kind };
  if (kind === null || kind === "part") patch.last_ok = now;
  try {
    const r = await db.from("school_links").update(patch).eq("id", linkId);
    if (r.error && !/column|schema cache/i.test(r.error.message)) console.error("link health failed", r.error.message);
  } catch { /* nevadí */ }
}

const DAY = 24 * 3600_000;

type Row = { id: string; user_id: string; system: string; status: string; token_enc: string | null; last_sync: string | null;
  last_error: string | null; last_try?: string | null; last_ok?: string | null; fail_kind?: string | null };

export type Light = "green" | "orange" | "red" | "gray";
export type SystemHealth = {
  id: string; name: string; light: Light; why: string;
  links: number; active: number; relogin: number; tried: number; failing: number;
  lastOk: string | null; lastTry: string | null; error: string | null;
};

const SYSTEMIC: string[] = ["down", "changed", "other"];

/** Semafor všech systémů z posledních výsledků stažení (bez jediného volání školních systémů). */
export async function healthReport(db: Db): Promise<{ systems: SystemHealth[]; sql: boolean; at: string }> {
  let sql = true;
  let res = await db.from("school_links").select("id,user_id,system,status,token_enc,last_sync,last_error,last_try,last_ok,fail_kind");
  if (res.error) { sql = false; res = await db.from("school_links").select("id,user_id,system,status,token_enc,last_sync,last_error"); }
  const rows = (res.data || []) as Row[];
  const now = Date.now();
  const systems = SYSTEMS.map((s) => {
    const all = rows.filter((r) => r.system === s.id);
    const active = all.filter((r) => r.status === "ok" && r.token_enc);
    const relogin = all.filter((r) => r.status !== "ok" || !r.token_enc);
    // Bez SQL: úspěch = last_sync, poslední chyba = last_error u propojení, které je ještě aktivní
    const lastOk = (r: Row) => r.last_ok ?? (sql ? null : r.last_sync);
    const kind = (r: Row): string | null => sql ? (r.fail_kind ?? null)
      : r.status !== "ok" ? "login" : r.last_error && !/^(no_lojzik|ai)$/.test(r.last_error) ? (r.last_error.startsWith("part:") ? "part" : "other") : null;
    const lastTry = (r: Row) => r.last_try ?? (sql ? null : r.last_sync);
    const recent = all.filter((r) => { const t = lastTry(r); return t && now - Date.parse(t) < DAY; });
    const failing = recent.filter((r) => SYSTEMIC.includes(kind(r) || ""));
    const partial = recent.filter((r) => kind(r) === "part");
    const loginFails = recent.filter((r) => kind(r) === "login");
    const okTimes = all.map(lastOk).filter(Boolean) as string[];
    const tryTimes = all.map(lastTry).filter(Boolean) as string[];
    const maxT = (l: string[]) => l.length ? l.reduce((a, b) => (a > b ? a : b)) : null;
    const errRow = failing[0] || partial[0];
    let light: Light, why: string;
    if (!all.length) { light = "gray"; why = "Nikdo zatím nepřipojil."; }
    else if (!recent.length) { light = "gray"; why = s.lunch ? "Za posledních 24 h nikdo neotevřel Obědy." : "Za posledních 24 h se nic nestahovalo."; }
    else if (failing.length && failing.length + loginFails.length === recent.length && failing.length >= Math.min(2, recent.length)) {
      light = "red"; why = "Žádné stažení za posledních 24 h neprošlo.";
    } else if (loginFails.length >= 3 && loginFails.length * 2 >= recent.length) {
      light = "red"; why = "Přihlášení neprošlo u většiny účtů najednou, asi změna v systému.";
    } else if (failing.length || partial.length) {
      light = "orange"; why = failing.length ? "Část stažení za posledních 24 h selhala." : "Stáhla se jen část dat.";
    } else { light = "green"; why = "Stažení za posledních 24 h prošla."; }
    return {
      id: s.id, name: s.name, light, why,
      links: all.length, active: active.length, relogin: relogin.length, tried: recent.length, failing: failing.length,
      lastOk: maxT(okTimes), lastTry: maxT(tryTimes),
      error: errRow ? (errRow.last_error || errRow.fail_kind || "").slice(0, 300) : null,
    };
  });
  return { systems, sql, at: new Date(now).toISOString() };
}

const admins = () => (process.env.ADMIN_EMAILS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
export const isAdmin = (email?: string | null) => !!email && admins().includes(email.toLowerCase());

const fmt = (iso: string | null) => iso ? new Intl.DateTimeFormat("cs-CZ", { timeZone: "Europe/Prague", dateStyle: "short", timeStyle: "short" }).format(new Date(iso)) : "nikdy";

/** Denní kontrola (plánovač ve 3:00): když nějaký systém svítí červeně, pošle správci e-mail přes Postmark. */
export async function dailyHealthCheck(db: Db) {
  const { systems } = await healthReport(db);
  const red = systems.filter((s) => s.light === "red");
  if (!red.length) return { red: 0, sent: false };
  const to = (process.env.FEEDBACK_EMAIL || admins()[0] || "support@aloiz.eu").trim(), token = process.env.POSTMARK_SERVER_TOKEN;
  if (!to || !token) return { red: red.length, sent: false };
  const lines = red.map((s) => "• " + s.name + ": " + s.why + "\n  Připojení: " + s.links + ", poslední úspěch: " + fmt(s.lastOk) +
    (s.error ? "\n  Chyba: " + s.error : ""));
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://aloiz.vercel.app").replace(/\/$/, "");
  const r = await fetch("https://api.postmarkapp.com/email", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", "X-Postmark-Server-Token": token },
    body: JSON.stringify({
      From: (process.env.FEEDBACK_FROM || to).trim(), To: to,
      Subject: "Aloiz · nefunguje " + red.map((s) => s.name).join(", "),
      TextBody: "Denní kontrola připojení našla výpadek:\n\n" + lines.join("\n\n") + "\n\nSemafor: " + site + "/admin\n",
      MessageStream: "outbound",
    }),
  }).catch((e) => { console.error("health email failed", e instanceof Error ? e.message : e); return null; });
  if (r && !r.ok) console.error("health email failed", r.status, (await r.text()).slice(0, 200));
  return { red: red.length, sent: !!r?.ok };
}

/** Rodiči neplatí přihlášení (asi změnil heslo): upozornění jen jemu. Když přihlášení zrovna neprochází
 *  u většiny účtů stejného systému, je to výpadek systému a rodiče se neruší. */
export async function tellRelogin(db: Db, link: { id: string; user_id: string; system: string }) {
  if (!pushConfigured()) return;
  try {
    const since = new Date(Date.now() - DAY).toISOString();
    const { data, error } = await db.from("school_links").select("fail_kind").eq("system", link.system).gte("last_try", since);
    if (!error) {
      const n = (data || []).length, bad = (data || []).filter((r) => r.fail_kind === "login").length;
      if (bad >= 3 && bad * 2 >= n) return;
    }
    const name = sysName(link.system);
    const { data: prof } = await db.from("profiles").select("lang").eq("id", link.user_id).maybeSingle();
    const lang = normLang(prof?.lang);
    await sendToUser(db, link.user_id, {
      title: dictText(lang, "relogin.h", name),
      body: dictText(lang, "relogin.p"),
      tag: "relogin-" + link.id, url: "/?go=schools",
    });
  } catch (e) { console.error("relogin push failed", e instanceof Error ? e.message : e); }
}
