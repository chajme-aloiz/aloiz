// GET /api/lojzik: kolik Lojzíků (použití AI) má přihlášený uživatel použito a zbývá.
// ?history=1 přidá přehled, na co byla AI použita (nejnovější nahoře).
import { matchAsks } from "@/lib/ask-match";
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { fullModules, quota, quotaJson } from "@/lib/lojzik";
import { receiptsOn } from "@/lib/receipts";
import { SUBS_TIER } from "@/lib/subs-server";
import { CAR_TIER, hasCars, rememberCarAccess } from "@/lib/cars";
import { CHRONICLE_TIER, chronicleFlags } from "@/lib/chronicle-server";
import { expensesFor } from "@/lib/expenses-server";
import { DOCS_TIER, hasDocs } from "@/lib/hlidac-server";
import { TT_TIER, timetableFlags } from "@/lib/timetable-server";
import { pocketFlags } from "@/lib/pocket-server";
import { POCKET_TIER } from "@/lib/pocket.js";
import { habitFlags } from "@/lib/habits-server";
import { HABIT_TIER } from "@/lib/habits.js";
import { isAdmin } from "@/lib/link-health";
import { isReviewer } from "@/lib/review";
import { modulesOpenUntil } from "@/lib/open-modules";
import { accountTag, playConfigured } from "@/lib/play";

/** Má rodina uložené účtenky? Po skončení tarifu zůstanou ke čtení. */
async function hasReceipts(db: ReturnType<typeof adminClient>, userId: string) {
  const fam = await db.from("family_members").select("family_id").eq("user_id", userId).maybeSingle();
  const q = db.from("receipts").select("id", { count: "exact", head: true });
  const r = await (fam.data?.family_id ? q.eq("family_id", fam.data.family_id) : q.eq("user_id", userId));
  return !r.error && (r.count || 0) > 0;
}

/** Má rodina uložené předplatné (supabase/predplatne-sluzby.sql)? Po skončení tarifu zůstane ke čtení. */
async function hasSubs(db: ReturnType<typeof adminClient>, userId: string) {
  const fam = await db.from("family_members").select("family_id").eq("user_id", userId).maybeSingle();
  const q = db.from("subs").select("id", { count: "exact", head: true });
  const r = await (fam.data?.family_id ? q.eq("family_id", fam.data.family_id) : q.eq("user_id", userId));
  return !r.error && (r.count || 0) > 0;
}
const carEmail = (e?: string | null) => isReviewer(e) || !!e && (process.env.CAR_EMAILS || "").split(",").map((x) => x.trim().toLowerCase()).includes(e.toLowerCase());

export async function GET(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  const db = adminClient();
  const q = await quota(db, user);
  const exp = await expensesFor(db, user);
  const open = modulesOpenUntil(); // testovací období: všechny moduly pro každého
  // Auto: od Zlaté klasiky (carAdd = smí měnit). Zapíše se i do databáze, ta pak nová auta bez tarifu nepustí (supabase/rychlost-a-prava.sql)
  const carAdd = !!open || fullModules(user.email) || (q.plan?.tier || 0) >= CAR_TIER || carEmail(user.email);
  await rememberCarAccess(db, user.id, carAdd);
  // admin: true jen pro správce (ADMIN_EMAILS), aplikace pak v menu ukáže odkaz na /admin
  const base = { ...quotaJson(q), ...(open ? { openUntil: open } : {}), ...(isAdmin(user.email) ? { admin: true } : {}), ...(open || receiptsOn(user.email) || q.plan || await hasReceipts(db, user.id) ? { receipts: true } : {}),
    // Předplatné: Zlatá klasika a vyšší (subsAdd = smí přidávat), po skončení tarifu jen ke čtení
    ...(open || receiptsOn(user.email) || (q.plan?.tier || 0) >= SUBS_TIER ? { subs: true, subsAdd: true } : await hasSubs(db, user.id) ? { subs: true } : {}),
    // Auto: uložená auta zůstanou ke čtení i po konci tarifu
    ...(carAdd ? { car: true, carAdd: true } : await hasCars(db, user.id) ? { car: true } : {}),
    // Kronika: od Zlaté klasiky, po konci tarifu jen ke čtení (lib/chronicle-server.ts)
    ...await chronicleFlags(db, user.id, fullModules(user.email) ? 3 : Math.max(q.plan?.tier || 0, open ? CHRONICLE_TIER : 0)),
    // Výdaje: Zlatá klasika a vyšší (expensesAdd = smí zapisovat), po skončení tarifu jen ke čtení
    ...(exp.on ? { expenses: true, expensesAdd: exp.add, expensesMax: exp.max } : {}),
    // Hlídač termínů: od Zlaté klasiky (docsAdd = smí přidávat), po skončení tarifu jen ke čtení
    ...(open || fullModules(user.email) || (q.plan?.tier || 0) >= DOCS_TIER ? { docs: true, docsAdd: true } : await hasDocs(db, user.id) ? { docs: true } : {}),
    // Rozvrh: od Zlaté klasiky (timetableAdd = smí měnit), uložený rozvrh zůstane ke čtení
    ...await timetableFlags(db, user.id, !!open || fullModules(user.email) || (q.plan?.tier || 0) >= TT_TIER),
    // Kapesné a Táta Banka: tarif určuje POCKET_TIER v lib/pocket.js, uložené zůstane ke čtení
    ...await pocketFlags(db, user.id, !!open || fullModules(user.email) || (q.plan?.tier || 0) >= POCKET_TIER),
    // Návyky: od Pohodindy (HABIT_TIER v lib/habits.js), uložené zůstanou ke čtení
    ...await habitFlags(db, user.id, !!open || fullModules(user.email) || (q.plan?.tier || 0) >= HABIT_TIER),
    // Nákup tarifů: jen když je placení nastavené (GOOGLE_PLAY_SERVICE_ACCOUNT); tag = kód účtu pro Google Play
    ...(playConfigured() && !user.is_anonymous ? { shop: true, tag: accountTag(user.id) } : {}) };
  if (!new URL(req.url).searchParams.get("history")) return Response.json(base);
  const r = await db.from("ai_usage").select("id,created_at,kind,label,source_id").eq("user_id", user.id)
    .order("created_at", { ascending: false }).limit(200);
  // U dotazů začátek otázky z historie Zeptat se (maže se po 90 dnech, pak zůstane jen „Dotaz“)
  const asks = r.data?.some((u) => u.kind === "dotaz")
    ? await db.from("ask_history").select("thread_id,question,created_at").eq("user_id", user.id)
      .gte("created_at", new Date(Date.now() - 90 * 86400_000).toISOString()).order("created_at", { ascending: false }).limit(400) : null;
  return Response.json({ ...base, history: r.error ? [] : matchAsks(r.data, asks?.data || []) });
}
