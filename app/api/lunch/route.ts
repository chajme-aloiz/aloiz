// /api/lunch: obědy ze Strava.cz a z iCanteen.
// GET: jídelníčky a objednávky všech propojených jídelen rodiny (vidí je dospělí s plným přístupem).
// POST {action:"link", system?, canteen, username, password, childId, id?}: připojit (nebo znovu přihlásit) účet jídelny.
//   system "strava" (výchozí): canteen = číslo jídelny; "icanteen": canteen = adresa jídelny (https://jidelna.skola.cz).
// POST {action:"change", id, cancel:[dny], order:[den:druh]}: zrušit / objednat obědy.
// PATCH {id, childId}: komu účet patří. DELETE ?id=: odpojit.
// Připojení leží v tabulce school_links (system = "strava", school_url = "strava:<číslo jídelny>";
// system = "icanteen", school_url = "icanteen:<adresa>"), heslo jen zašifrované.
// Plánovač je nestahuje: jídelna se volá jen, když se rodič dívá nebo něco mění.
import { z } from "zod";
import { adminClient, emailAllowed, userFromRequest, isAnon, registerOnly } from "@/lib/supabase-server";
import { open, seal, secretConfigured } from "@/lib/secret-box";
import { accessFor, familiesOf } from "@/lib/family";
import * as st from "@/lib/strava";
import * as ic from "@/lib/icanteen";
import * as wk from "@/lib/webkredit";
import { kindOf, noteHealth } from "@/lib/link-health";
import { modulesOpen } from "@/lib/open-modules";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Link = { id: string; user_id: string; system: string; child_id: string | null; school_name: string; school_url: string; username: string; student_name: string; token_enc: string | null; status: string };
const COLS = "id,user_id,system,child_id,school_name,school_url,username,student_name,token_enc,status";
const SYSTEMS = ["strava", "icanteen", "webkredit"];
const canteenOf = (l: Link) => l.school_url.replace(/^(strava|icanteen|webkredit):/, "");
const sysOf = (l: Link) => l.system === "icanteen" || l.system === "webkredit" ? l.system : "strava";
type Fns<T> = { strava: (s: st.Session) => Promise<T>; icanteen: (s: ic.Session) => Promise<T>; webkredit: (s: wk.Session) => Promise<T> };

/** Přihlásí se do jídelny podle systému, udělá `fn` a odhlásí se. */
function withLogin<T>(sys: string, canteen: string, user: string, pw: string, fn: Fns<T>) {
  return sys === "icanteen" ? ic.withLogin(canteen, user, pw, fn.icanteen)
    : sys === "webkredit" ? wk.withLogin(canteen, user, pw, fn.webkredit) : st.withLogin(canteen, user, pw, fn.strava);
}
const loginOf = <T,>(l: Link, fn: Fns<T>) =>
  withLogin(sysOf(l), canteenOf(l), l.username, pwOf(l), fn);
const sealPw = (pw: string, userId: string) => seal(JSON.stringify({ pw }), userId);
const pwOf = (l: Link) => (JSON.parse(open(l.token_enc || "", l.user_id)) as { pw: string }).pw;

function errOf(e: unknown) {
  if (e instanceof st.StravaAuthError) return { error: "bad_login", detail: e.message.slice(0, 160) };
  const reason = e instanceof st.StravaError ? e.reason : "other";
  return { error: "st_" + reason, detail: (e instanceof Error ? e.message : String(e)).slice(0, 200) };
}

/** Účty, jejichž jídelny přihlášený vidí: on sám a ostatní dospělí s plným přístupem v jeho rodině. */
async function familyUsers(userId: string) {
  const db = adminClient();
  const fam = (await familiesOf(db, [userId])).get(userId);
  if (!fam) return [userId];
  const { data, error } = await db.from("family_members").select("user_id,role").eq("family_id", fam);
  if (error) return [userId];
  return [...new Set([userId, ...(data || []).filter((r) => r.role !== "read").map((r) => r.user_id as string)])];
}

async function linksFor(userId: string, id?: string) {
  let q = adminClient().from("school_links").select(COLS).in("system", SYSTEMS).in("user_id", await familyUsers(userId)).order("created_at");
  if (id) q = q.eq("id", id);
  const { data, error } = await q;
  if (error) return null;
  return (data || []) as Link[];
}

const pub = (l: Link) => ({ id: l.id, system: sysOf(l), childId: l.child_id, canteen: canteenOf(l), canteenName: l.school_name, username: l.username, name: l.student_name, status: l.status, mine: true });

async function gate(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return { res: Response.json({ error: "login" }, { status: 401 }) };
  // Zkouška bez registrace: obědy jen ukázat (prázdné), propojit až po registraci (v testovacím období jde i bez ní)
  if (isAnon(user) && !modulesOpen()) return { res: req.method === "GET" ? Response.json({ configured: true, links: [] }) : registerOnly() };
  if (!secretConfigured()) return { res: Response.json({ configured: false, links: [] }) };
  const acc = await accessFor(adminClient(), user.id);
  if (!acc.full) return { res: Response.json({ configured: true, links: [], ro: true }) };
  return { user };
}

export async function GET(req: Request) {
  const g = await gate(req); if (g.res) return g.res;
  // ?raw=<id>: technický detail jedné jídelny (co Strava.cz hlásí u každého jídla)
  const rawId = new URL(req.url).searchParams.get("raw");
  if (rawId) {
    const [l] = (/^[\w-]{36}$/.test(rawId) && await linksFor(g.user.id, rawId)) || [];
    if (!l || !l.token_enc) return Response.json({ error: "not_found" }, { status: 404 });
    try {
      const { result, account } = await loginOf(l, { strava: async (s) => ({ rows: await s.raw() }), icanteen: (s) => s.raw(), webkredit: (s) => s.raw() });
      return Response.json({ ok: true, balance: account.balance, ...result });
    } catch (e) { return Response.json(errOf(e), { status: 502 }); }
  }
  const links = await linksFor(g.user.id);
  if (!links) return Response.json({ configured: false, sql: true, links: [] });
  const today = new Date(Date.now() + 3600_000).toISOString().slice(0, 10); // přibližně český den
  const out = await Promise.all(links.map(async (l) => {
    const base = { ...pub(l), mine: l.user_id === g.user.id };
    if (l.status !== "ok" || !l.token_enc) return { ...base, error: "relogin" };
    try {
      const { result, account } = await loginOf(l, { strava: (s) => s.menu(), icanteen: (s) => s.menu(), webkredit: (s) => s.menu() });
      await noteHealth(adminClient(), l.id, null); // semafor připojení
      return { ...base, account, days: result.filter((d) => d.date >= today) };
    } catch (e) {
      if (e instanceof st.StravaAuthError) await adminClient().from("school_links").update({ status: "relogin", last_error: "login" }).eq("id", l.id);
      else await adminClient().from("school_links").update({ last_error: (e instanceof Error ? e.message : String(e)).slice(0, 900) }).eq("id", l.id);
      await noteHealth(adminClient(), l.id, kindOf(e));
      console.error(sysOf(l) + " menu failed", e instanceof Error ? e.message : e);
      return { ...base, ...errOf(e), ...(e instanceof st.StravaAuthError ? { error: "relogin" } : {}) };
    }
  }));
  return Response.json({ configured: true, links: out });
}

const LinkBody = z.object({
  action: z.literal("link"), id: z.string().uuid().optional(), system: z.enum(["strava", "icanteen", "webkredit"]).default("strava"),
  canteen: z.string().trim().min(1).max(300), username: z.string().trim().min(1).max(120), password: z.string().min(1).max(200),
  childId: z.string().max(80).nullable().default(null),
});
const ChangeBody = z.object({
  action: z.literal("change"), id: z.string().uuid(),
  cancel: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(62).default([]),
  order: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}:[A-Z0-9]{1,6}$/)).max(62).default([]),
});

export async function POST(req: Request) {
  const g = await gate(req); if (g.res) return g.res;
  if (!emailAllowed(g.user.email)) return Response.json({ error: "not_allowed" }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (body?.action === "change") {
    const b = ChangeBody.safeParse(body);
    if (!b.success) return Response.json({ error: "bad_input" }, { status: 400 });
    const [l] = (await linksFor(g.user.id, b.data.id)) || [];
    if (!l) return Response.json({ error: "not_found" }, { status: 404 });
    if (l.status !== "ok" || !l.token_enc) return Response.json({ error: "relogin" }, { status: 409 });
    try {
      const { cancel, order } = b.data;
      const { result, account } = await loginOf(l, { strava: (s) => st.change(s, cancel, order), icanteen: (s) => ic.change(s, cancel, order), webkredit: (s) => wk.change(s, cancel, order) });
      const today = new Date(Date.now() + 3600_000).toISOString().slice(0, 10);
      return Response.json({ ok: true, changed: result.changed, late: result.late, failed: result.failed, account, days: result.days.filter((d) => d.date >= today) });
    } catch (e) {
      if (e instanceof st.StravaAuthError) {
        await adminClient().from("school_links").update({ status: "relogin", last_error: "login" }).eq("id", l.id);
        return Response.json({ error: "relogin" }, { status: 409 });
      }
      console.error(sysOf(l) + " change failed", e instanceof Error ? e.message : e);
      return Response.json(errOf(e), { status: 502 });
    }
  }
  const b = LinkBody.safeParse(body);
  if (!b.success) return Response.json({ error: "bad_input" }, { status: 400 });
  const { system, username, password } = b.data;
  const canteen = system === "icanteen" ? ic.canteenUrl(b.data.canteen) : system === "webkredit" ? wk.canteenUrl(b.data.canteen)
    : /^\d{1,6}$/.test(b.data.canteen) ? b.data.canteen : null;
  if (!canteen) return Response.json({ error: system === "strava" ? "bad_input" : "bad_url" }, { status: 400 });
  let account: st.Account;
  try {
    account = (await withLogin(system, canteen, username, password, { strava: async () => null, icanteen: async () => null, webkredit: async () => null })).account;
  } catch (e) {
    console.error(system + " link failed", e instanceof Error ? e.message : e);
    // Jídelna jen s nezabezpečenou adresou (http): heslo tam neposíláme
    if (/^\s*http:/i.test(b.data.canteen) && !(e instanceof st.StravaAuthError)) return Response.json({ error: "no_https" }, { status: 400 });
    return Response.json(errOf(e), { status: e instanceof st.StravaAuthError ? 400 : 502 });
  }
  const db = adminClient();
  // Znovu přihlásit smí kterýkoli dospělý z rodiny; heslo se pak zašifruje pro jeho účet
  if (b.data.id && !((await linksFor(g.user.id, b.data.id)) || []).length) return Response.json({ error: "not_found" }, { status: 404 });
  const row = {
    user_id: g.user.id, system, school_url: system + ":" + canteen,
    school_name: account.canteen || (system !== "strava" ? new URL(canteen).hostname : "Strava.cz " + canteen),
    username, student_name: account.name.slice(0, 120), child_id: b.data.childId || null,
    token_enc: sealPw(password, g.user.id), status: "ok", last_error: null,
  };
  const r = b.data.id
    ? await db.from("school_links").update(row).eq("id", b.data.id).select(COLS).single()
    : await db.from("school_links").insert(row).select(COLS).single();
  if (r.error || !r.data) {
    console.error(system + " link save failed", r.error?.message);
    return Response.json({ error: r.error?.code === "23505" ? "exists" : "sql" }, { status: 500 });
  }
  return Response.json({ ok: true, link: pub(r.data as Link) });
}

export async function PATCH(req: Request) {
  const g = await gate(req); if (g.res) return g.res;
  const b = z.object({ id: z.string().uuid(), childId: z.string().max(80).nullable() }).safeParse(await req.json().catch(() => null));
  if (!b.success) return Response.json({ error: "bad_input" }, { status: 400 });
  const [l] = (await linksFor(g.user.id, b.data.id)) || [];
  if (!l) return Response.json({ error: "not_found" }, { status: 404 });
  const r = await adminClient().from("school_links").update({ child_id: b.data.childId }).eq("id", l.id);
  if (r.error) return Response.json({ error: "failed" }, { status: 500 });
  return Response.json({ ok: true });
}

export async function DELETE(req: Request) {
  const g = await gate(req); if (g.res) return g.res;
  const id = new URL(req.url).searchParams.get("id") || "";
  const [l] = (/^[\w-]{36}$/.test(id) && await linksFor(g.user.id, id)) || [];
  if (!l) return Response.json({ error: "not_found" }, { status: 404 });
  const r = await adminClient().from("school_links").delete().eq("id", l.id);
  if (r.error) return Response.json({ error: "failed" }, { status: 500 });
  return Response.json({ ok: true });
}
