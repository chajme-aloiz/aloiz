// /api/school: propojení se školním systémem (zatím Bakaláři).
// GET: seznam propojení přihlášeného rodiče. POST: propojit (nebo znovu přihlásit). DELETE ?id=: odpojit.
// Heslo se použije jen k prvnímu přihlášení a nikam se neukládá. Uloží se jen zašifrovaný obnovovací klíč.
import { after } from "next/server";
import { z } from "zod";
import { adminClient, emailAllowed, userFromRequest } from "@/lib/supabase-server";
import { secretConfigured, seal } from "@/lib/secret-box";
import { PUBLIC_COLS, syncLink, type SchoolLink } from "@/lib/school-sync";
import * as bk from "@/lib/bakalari";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (!secretConfigured()) return Response.json({ configured: false, links: [] });
  const { data, error } = await adminClient().from("school_links").select(PUBLIC_COLS).eq("user_id", user.id).order("created_at");
  if (error) return Response.json({ configured: false, sql: true, links: [] });
  return Response.json({ configured: true, links: data || [] });
}

const Body = z.object({
  id: z.string().uuid().optional(), // znovu přihlásit existující propojení
  schoolUrl: z.string().max(300),
  schoolName: z.string().max(200).default(""),
  username: z.string().min(1).max(120),
  password: z.string().min(1).max(200),
  childId: z.string().max(80).nullable().default(null),
});

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (!emailAllowed(user.email)) return Response.json({ error: "not_allowed" }, { status: 403 });
  if (!secretConfigured()) return Response.json({ error: "not_configured" }, { status: 503 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_input" }, { status: 400 });
  const b = parsed.data;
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
