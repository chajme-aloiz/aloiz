// /api/school: propojení se školním systémem (Bakaláři, EduPage, Škola OnLine).
// GET: seznam propojení přihlášeného rodiče. POST: propojit (nebo znovu přihlásit). DELETE ?id=: odpojit.
// Bakaláři: heslo se použije jen k prvnímu přihlášení, uloží se jen zašifrovaný obnovovací klíč.
// Škola OnLine: stejně jako Bakaláři, jen jedna společná adresa pro všechny školy.
// Twigsee (školky): jedna adresa pro všechny, obnovovací klíč nemá. Uloží se zašifrovaný přístupový klíč a otisk hesla (ne heslo).
// EduPage: obnovovací klíč nemá, uloží se zašifrované cookies relace a heslo (pro nové přihlášení, až relace vyprší).
import { after } from "next/server";
import { z } from "zod";
import { adminClient, emailAllowed, userFromRequest, isAnon, registerOnly } from "@/lib/supabase-server";
import { secretConfigured, seal } from "@/lib/secret-box";
import { PUBLIC_COLS, sealEp, sealTw, syncLink, type SchoolLink } from "@/lib/school-sync";
import * as ep from "@/lib/edupage";
import * as bk from "@/lib/bakalari";
import * as so from "@/lib/skolaonline";
import * as tw from "@/lib/twigsee";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (!secretConfigured()) return Response.json({ configured: false, links: [] });
  const { data, error } = await adminClient().from("school_links").select(PUBLIC_COLS).eq("user_id", user.id).not("system", "in", "(strava,icanteen,webkredit)").order("created_at");
  if (error) return Response.json({ configured: false, sql: true, links: [] });
  return Response.json({ configured: true, links: data || [] });
}

const Body = z.object({
  id: z.string().uuid().optional(), // znovu přihlásit existující propojení
  system: z.enum(["bakalari", "edupage", "skolaonline", "twigsee"]).default("bakalari"),
  schoolUrl: z.string().max(300),
  schoolName: z.string().max(200).default(""),
  username: z.string().min(1).max(120),
  password: z.string().min(1).max(200),
  childId: z.string().max(80).nullable().default(null),
});

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (isAnon(user)) return registerOnly(); // zkouška bez registrace
  if (!emailAllowed(user.email)) return Response.json({ error: "not_allowed" }, { status: 403 });
  if (!secretConfigured()) return Response.json({ error: "not_configured" }, { status: 503 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_input" }, { status: 400 });
  const b = parsed.data;
  if (b.system === "edupage") return linkEduPage(user.id, b);
  if (b.system === "skolaonline") return linkSol(user.id, b);
  if (b.system === "twigsee") return linkTw(user.id, b);
  const url0 = bk.normalizeSchoolUrl(b.schoolUrl);
  if (!url0) return Response.json({ error: "bad_url" }, { status: 400 });

  let tokens: bk.Tokens, me: bk.BkUser = {}, url = url0;
  try {
    const t = await bk.login(url0, b.username.trim(), b.password);
    tokens = t; url = t.base;
    me = await bk.user(url, tokens.access).catch(() => ({}));
  } catch (e) {
    if (e instanceof bk.BakalariAuthError) return Response.json({ error: "bad_login" }, { status: 400 });
    const reason = e instanceof bk.BakalariError ? e.reason : "other";
    console.error("bakalari link failed", reason, e instanceof Error ? e.message : e);
    return Response.json({ error: "bk_" + reason, detail: (e instanceof Error ? e.message : String(e)).slice(0, 160) }, { status: 502 });
  }
  // Rodičovský účet: jméno žáka je v seznamu Students, žákovský účet má jméno přímo
  const student = (me.UserType === "parents" ? me.Students?.[0]?.FullName : me.FullName) || me.FullName || "";
  const db = adminClient();
  const row = {
    user_id: user.id, system: "bakalari", school_url: url, school_name: b.schoolName.trim() || me.SchoolOrganizationName || new URL(url).hostname,
    username: b.username.trim(), student_name: student.slice(0, 120), child_id: b.childId || null,
    token_enc: seal(tokens.refresh, user.id), status: "ok", last_error: null,
  };
  const r = b.id
    ? await db.from("school_links").update(row).eq("id", b.id).eq("user_id", user.id).select("*").single()
    : await db.from("school_links").insert(row).select("*").single();
  if (r.error || !r.data) {
    console.error("school link save failed", r.error?.message);
    return Response.json({ error: r.error?.code === "23505" ? "exists" : "sql" }, { status: 500 });
  }
  // První stažení proběhne na pozadí, rodič nemusí čekat
  const link = r.data as SchoolLink;
  after(() => syncLink(db, link).then(() => undefined, (e) => console.error("first school sync failed", e)));
  const { token_enc: _drop, ...pub } = link;
  void _drop;
  return Response.json({ ok: true, link: pub });
}

async function save(userId: string, id: string | undefined, row: Record<string, unknown>) {
  const db = adminClient();
  const r = id
    ? await db.from("school_links").update(row).eq("id", id).eq("user_id", userId).select("*").single()
    : await db.from("school_links").insert(row).select("*").single();
  if (r.error || !r.data) {
    console.error("school link save failed", r.error?.message);
    return Response.json({ error: r.error?.code === "23505" ? "exists" : "sql" }, { status: 500 });
  }
  const link = r.data as SchoolLink;
  after(() => syncLink(db, link).then(() => undefined, (e) => console.error("first school sync failed", e)));
  const { token_enc: _drop, ...pub } = link;
  void _drop;
  return Response.json({ ok: true, link: pub });
}

async function linkEduPage(userId: string, b: z.infer<typeof Body>) {
  const sub0 = ep.normalizeSubdomain(b.schoolUrl);
  if (!sub0) return Response.json({ error: "ep_bad_url" }, { status: 400 });
  const username = b.username.trim();
  let jar: ep.Jar, sub = sub0, me: Awaited<ReturnType<typeof ep.home>> = null;
  try {
    const r = await ep.login(sub0, username, b.password);
    jar = r.jar; sub = r.sub;
    me = await ep.home(jar, sub).catch(() => null);
  } catch (e) {
    if (e instanceof ep.EduPageAuthError) return Response.json({ error: "bad_login", detail: e.message.slice(0, 160) }, { status: 400 });
    const reason = e instanceof ep.EduPageError ? e.reason : "other";
    console.error("edupage link failed", reason, e instanceof Error ? e.message : e);
    return Response.json({ error: "ep_" + reason, detail: (e instanceof Error ? e.message : String(e)).slice(0, 200) }, { status: 502 });
  }
  return save(userId, b.id, {
    user_id: userId, system: "edupage", school_url: ep.baseUrl(sub), school_name: b.schoolName.trim() || me?.user.school || sub + ".edupage.org",
    username, student_name: (me?.user.students.join(", ") || "").slice(0, 120), child_id: b.childId || null,
    token_enc: sealEp({ jar, pw: b.password }, userId), status: "ok", last_error: null,
  });
}

async function linkSol(userId: string, b: z.infer<typeof Body>) {
  const username = b.username.trim();
  let tokens: so.Tokens, me: so.SolUser = {};
  try {
    tokens = await so.login(username, b.password);
    me = await so.user(tokens.access).catch(() => ({}));
  } catch (e) {
    if (e instanceof so.SolAuthError) return Response.json({ error: "bad_login", detail: e.message.slice(0, 160) }, { status: 400 });
    const reason = e instanceof so.SolError ? e.reason : "other";
    console.error("skolaonline link failed", reason, e instanceof Error ? e.message : e);
    return Response.json({ error: "so_" + reason, detail: (e instanceof Error ? e.message : String(e)).slice(0, 200) }, { status: 502 });
  }
  return save(userId, b.id, {
    user_id: userId, system: "skolaonline", school_url: "https://aplikace.skolaonline.cz", school_name: b.schoolName.trim() || me.schoolOrganizationName || "Škola OnLine",
    username, student_name: so.students(me).map((s) => s.name).join(", ").slice(0, 120), child_id: b.childId || null,
    token_enc: seal(tokens.refresh, userId), status: "ok", last_error: null,
  });
}

async function linkTw(userId: string, b: z.infer<typeof Body>) {
  const email = b.username.trim();
  const hash = tw.passwordHash(b.password);
  let token: string, kids: { id: string; name: string }[] = [];
  try {
    token = (await tw.login(email, hash)).token;
    kids = await tw.children({ token, hash, email }).catch(() => []);
  } catch (e) {
    if (e instanceof tw.TwAuthError) return Response.json({ error: "bad_login", detail: e.message.slice(0, 160) }, { status: 400 });
    const reason = e instanceof tw.TwError ? e.reason : "other";
    console.error("twigsee link failed", reason, e instanceof Error ? e.message : e);
    return Response.json({ error: "tw_" + reason, detail: (e instanceof Error ? e.message : String(e)).slice(0, 200) }, { status: 502 });
  }
  return save(userId, b.id, {
    user_id: userId, system: "twigsee", school_url: "https://app.twigsee.com", school_name: b.schoolName.trim() || "Twigsee",
    username: email, student_name: kids.map((k) => k.name).join(", ").slice(0, 120), child_id: b.childId || null,
    token_enc: sealTw({ token, hash }, userId), status: "ok", last_error: null,
  });
}

export async function DELETE(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id") || "";
  const r = await adminClient().from("school_links").delete().eq("id", id).eq("user_id", user.id);
  if (r.error) return Response.json({ error: "failed" }, { status: 500 });
  return Response.json({ ok: true });
}

// Změna člena rodiny u propojení
export async function PATCH(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  const b = z.object({ id: z.string().uuid(), childId: z.string().max(80).nullable() }).safeParse(await req.json().catch(() => null));
  if (!b.success) return Response.json({ error: "bad_input" }, { status: 400 });
  const r = await adminClient().from("school_links").update({ child_id: b.data.childId }).eq("id", b.data.id).eq("user_id", user.id);
  if (r.error) return Response.json({ error: "failed" }, { status: 500 });
  return Response.json({ ok: true });
}
