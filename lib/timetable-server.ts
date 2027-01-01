// Modul Rozvrh na serveru (od tarifu Zlatá klasika, uživatel 29. 12. 2026): stažení ze školního systému, upozornění na změnu
// začátku nebo konce vyučování a řádky do ranního a večerního souhrnu. Pravidla jsou v lib/timetable.js.
// Stažení ze školy nejde přes AI, takže nestojí Lojzíka. Rozvrh se obnovuje spolu se zprávami (lib/school-sync.ts, každé 4 h).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SchoolLink } from "@/lib/school-sync";
import * as bk from "@/lib/bakalari";
import * as ep from "@/lib/edupage";
import * as so from "@/lib/skolaonline";
import type { TtDays, TtTable, TtWork } from "@/lib/bakalari";
import { open, seal } from "@/lib/secret-box";
import { accessFor, inScope, kidsAsSeenBy, scopeOf, seesMember } from "@/lib/family";
import { fullModules, paidPlan } from "@/lib/lojzik";
import { modulesOpen } from "@/lib/open-modules";
import { normLang, type Lang } from "@/lib/i18n-server";
import { dictText } from "@/lib/i18n-dict";
import { sendToUser, pushConfigured } from "@/lib/push";
import { modsOffOf } from "@/lib/modules-off";
import { addDays, localNow } from "@/lib/notify";
import { docOwner } from "@/lib/hlidac.js";
import { holidayName, holidaysBetween, isDistrict, memberDistrict } from "@/lib/holidays.js";
import { randomUUID } from "node:crypto";
import { bringOn, cleanTable, cleanWork, dayShift, mondayOf, shareWork, splitDoubles, subjectsOf, tableFromDays, ttDay, workOn } from "@/lib/timetable.js";

/** Od kterého tarifu je modul Rozvrh (2 = Zlatá klasika) */
export const TT_TIER = 2;
/** Školní systémy, ze kterých jde rozvrh stáhnout (Twigsee je pro školky, rozvrh nemá) */
export const TT_SYSTEMS = ["bakalari", "edupage", "skolaonline"];
const TZ = "Europe/Prague";

export type Timetable = {
  child_id: string; source: string; link_id: string | null; student: string; hours: TtTable["hours"]; lessons: TtTable["lessons"];
  days: TtDays; bring: Record<string, string>; notify: boolean; synced_at: string | null; updated_at: string;
  work?: TtWork[]; notes?: TtWork[]; // písemky a úkoly (rozvrh-ukoly.sql)
};

/** Smí účet rozvrh zakládat a měnit? */
export async function timetableFor(db: SupabaseClient, user: { id: string; email?: string | null }) {
  if (modulesOpen() || fullModules(user.email)) return true;
  return ((await paidPlan(db, user.id)).plan?.tier || 0) >= TT_TIER;
}

type Kid = { id: string; name: string; nicks?: string; district?: string | null; adult?: boolean | null; family_id?: string | null };
/** Členové, které účet vidí (rodina, společné děti, u chůvy jen vybraní) */
async function kidsOf(db: SupabaseClient, userId: string): Promise<Kid[]> {
  const [scope, access] = await Promise.all([scopeOf(db, userId), accessFor(db, userId)]);
  const { data } = await inScope(db.from("children").select("*"), scope, "id");
  return ((data || []) as Kid[]).filter((k) => seesMember(access, k.id));
}
/** Dítě, jehož rozvrh smí účet měnit, jinak null */
export async function editableKid(db: SupabaseClient, userId: string, childId: string) {
  if (!(await accessFor(db, userId)).full) return null;
  return (await kidsOf(db, userId)).find((k) => k.id === childId) || null;
}

/** Písemka nebo úkol ze zprávy: kid "" = nejde poznat čí, d "" = den zpráva neříká */
export type FoundWork = { kid: string; k: "test" | "hw"; d: string; s: string; x: string };
/** Rozvrhy, do kterých jde písemky zapisovat (děti, které účet smí měnit). Prázdné i bez spuštěného rozvrh-ukoly.sql. */
export async function workTables(db: SupabaseClient, userId: string) {
  if (!(await accessFor(db, userId)).full) return [];
  const kids = await kidsOf(db, userId);
  if (!kids.length) return [];
  const { data, error } = await db.from("timetables").select("*").in("child_id", kids.map((k) => k.id));
  if (error) { console.error("timetable work failed", error.message); return []; }
  return ((data || []) as Timetable[]).filter((tt) => Array.isArray(tt.notes)).map((tt) => ({ id: tt.child_id, tt, kid: kids.find((k) => k.id === tt.child_id)!, subjects: subjectsOf(tt) as string[] }));
}
/** Zapíše písemky a úkoly k rozvrhům; ask = to, u čeho se nepozná dítě nebo den */
export async function saveNotes(db: SupabaseClient, tables: Awaited<ReturnType<typeof workTables>>, found: FoundWork[], today: string, lang: Lang, base: string) {
  const r = shareWork(found, tables.map((x) => ({ id: x.id, tt: x.tt, freeOn: (d: string) => freeName(d, lang, base, x.kid.district) })), today, randomUUID);
  for (const p of r.put) {
    const u = await db.from("timetables").update({ notes: p.notes }).eq("child_id", p.id);
    if (u.error) throw new Error("timetable work save failed: " + u.error.message);
  }
  return { n: r.n, kid: r.kid, day: r.day, ask: r.ask as FoundWork[] };
}

/** Příznaky pro aplikaci: timetable = modul ukázat, timetableAdd = smí měnit. Bez tabulky (nespuštěné rozvrh.sql) nic. */
export async function timetableFlags(db: SupabaseClient, userId: string, paid: boolean) {
  const ids = (await kidsOf(db, userId)).map((k) => k.id);
  const r = await db.from("timetables").select("child_id", { count: "exact", head: true }).in("child_id", ids);
  if (r.error) return {};
  // Uložený rozvrh zůstane ke čtení i po konci tarifu a vidí ho celá rodina
  return paid ? { timetable: true, timetableAdd: true } : (r.count || 0) > 0 ? { timetable: true } : {};
}

// ---------- stažení ze školy ----------
type Student = { id: string; name: string };
type Pull = { students: Student[]; get: (studentId: string) => Promise<{ days: TtDays; table: TtTable | null }>;
  work?: (st: Student) => Promise<TtWork[]> }; // work = písemky a úkoly; Škola OnLine je v rozhraní pro aplikace nemá popsané

/** Přihlásí se k propojení (zamčenému přes claimLink) a vrátí žáky účtu a funkci na stažení rozvrhu. */
async function openLink(db: SupabaseClient, link: SchoolLink, today: string): Promise<Pull> {
  const keep = async (secret: string) => {
    const r = await db.from("school_links").update({ token_enc: seal(secret, link.user_id) }).eq("id", link.id);
    if (r.error) console.error("school token save failed", r.error.message);
  };
  const secret = open(link.token_enc!, link.user_id), monday = mondayOf(addDays(today, 2)); // o víkendu už od příštího týdne
  if (link.system === "bakalari") {
    const tok = await bk.refresh(link.school_url, secret);
    await keep(tok.refresh);
    // Účet Bakalářů patří vždy jednomu žákovi
    return { students: [{ id: "", name: link.student_name }], get: () => bk.timetable(link.school_url, tok.access, [monday, addDays(monday, 7)]),
      work: async () => bk.parseHomeworks(await bk.homeworks(link.school_url, tok.access, addDays(today, -14), addDays(today, 30))) };
  }
  if (link.system === "skolaonline") {
    const tok = await so.refresh(secret);
    await keep(tok.refresh);
    return { students: so.students(await so.user(tok.access)), get: async (id) => ({ days: await so.timetable(tok.access, id, monday), table: null }) };
  }
  const sub = ep.subFromUrl(link.school_url), saved = JSON.parse(secret) as { jar?: ep.Jar; pw?: string };
  let jar = saved.jar || {}, h = Object.keys(jar).length ? await ep.home(jar, sub) : null;
  if (!h) {
    if (!saved.pw) throw new ep.EduPageAuthError("no password");
    jar = (await ep.login(sub, link.username, saved.pw)).jar;
    h = await ep.home(jar, sub);
    if (!h) throw new ep.EduPageError("logged in, but /user/ shows login page", "changed");
    await keep(JSON.stringify({ ...saved, jar }));
  }
  const at = h;
  return { students: at.book.students, get: async (id) => ({ days: await ep.timetable(jar, sub, at.user.gsechash, id, monday, addDays(monday, 13), at.book), table: null }),
    work: async (st) => ep.parseWork((await ep.timeline(jar, sub, addDays(today, -30)).catch(() => null)) || at.items, at.book, st) };
}

/** Nový stav rozvrhu po stažení; null = škola nic neposlala */
function merge(old: Pick<Timetable, "hours" | "lessons"> | null, got: { days: TtDays; table: TtTable | null }) {
  const table = got.table ? cleanTable(got.table.hours, got.table.lessons) : { hours: [], lessons: [] };
  const days = splitDoubles(got.days, [...table.hours, ...(old?.hours || [])]) as TtDays;
  const next = table.lessons.length ? table : tableFromDays(days, old || {});
  return next.lessons.length || Object.keys(days).length ? { ...next, days } : null;
}

/** Písemky a úkoly k hodinám. Chyba tu nesmí shodit rozvrh: zůstane, co bylo. Bez sloupce work (nespuštěné rozvrh-ukoly.sql) se nic neděje. */
async function saveWork(db: SupabaseClient, childId: string, pull: Pull, st: Student, today: string) {
  if (!pull.work) return;
  try {
    const r = await db.from("timetables").update({ work: cleanWork(await pull.work(st), today) }).eq("child_id", childId);
    if (r.error && !["42703", "PGRST204"].includes(r.error.code)) throw new Error(r.error.message);
  } catch (e) { console.error("timetable work failed", e instanceof Error ? e.message : e); }
}

export type PullResult = { ok: true } | { students: Student[] } | { error: "empty" };
/** První stažení rozvrhu dítěte (propojení už je zamčené). Když není jasné, který žák to je, vrátí jejich seznam. */
export async function pullTimetable(db: SupabaseClient, link: SchoolLink, kid: Kid, student: string | null, bring: (subjects: Pick<Timetable, "lessons" | "days">) => Record<string, string>): Promise<PullResult> {
  const today = localNow(new Date(), TZ).date, pull = await openLink(db, link, today);
  let st = pull.students.length === 1 ? pull.students[0] : pull.students.find((s) => s.id === student);
  if (!st && pull.students.length) {
    const match = pull.students.filter((s) => docOwner(s.name, [{ id: kid.id, name: kid.name, nicks: kid.nicks || "" }]));
    if (match.length !== 1) return { students: pull.students };
    st = match[0];
  }
  if (!st) return { error: "empty" };
  const { data: old } = await db.from("timetables").select("*").eq("child_id", kid.id).maybeSingle();
  const next = merge(null, await pull.get(st.id));
  if (!next) return { error: "empty" };
  const now = new Date().toISOString();
  const r = await db.from("timetables").upsert({ child_id: kid.id, source: "school", link_id: link.id, student: st.id, ...next,
    bring: { ...bring(next), ...((old?.bring as Record<string, string>) || {}) }, synced_at: now, updated_at: now });
  if (r.error) throw new Error("timetable save failed: " + r.error.message);
  await saveWork(db, kid.id, pull, st, today);
  return { ok: true };
}

/** Obnoví rozvrhy, které se z propojení stahují (propojení už je zamčené). Po konci tarifu se přestanou obnovovat. */
export async function syncTimetables(db: SupabaseClient, linkId: string) {
  const { data, error } = await db.from("timetables").select("*").eq("link_id", linkId);
  if (error || !data?.length) return 0;
  const { data: row } = await db.from("school_links").select("*").eq("id", linkId).maybeSingle();
  const link = row as SchoolLink | null;
  if (!link?.token_enc) return 0;
  const { data: prof } = await db.from("profiles").select("id,email").eq("id", link.user_id).maybeSingle();
  if (!prof || !await timetableFor(db, prof as { id: string; email: string })) return 0;
  const local = localNow(new Date(), TZ), pull = await openLink(db, link, local.date);
  let n = 0;
  for (const tt of data as Timetable[]) {
    const st = pull.students.length === 1 ? pull.students[0].id : tt.student;
    const next = merge(tt, await pull.get(st));
    if (!next) continue;
    const r = await db.from("timetables").update({ ...next, synced_at: new Date().toISOString() }).eq("child_id", tt.child_id);
    if (r.error) { console.error("timetable update failed", r.error.message); continue; }
    n++;
    await saveWork(db, tt.child_id, pull, pull.students.find((s) => s.id === st) || { id: st, name: link.student_name }, local.date);
    if (tt.notify) await tellShift(db, tt, next.days, local).catch((e) => console.error("timetable push failed", e instanceof Error ? e.message : e));
  }
  return n;
}

/** Změnil se začátek nebo konec dneška či zítřka? Pošle upozornění dospělým, kteří dítě vidí. V noci ne: ráno je změna v souhrnu. */
async function tellShift(db: SupabaseClient, tt: Timetable, days: TtDays, local: { date: string; time: string }) {
  if (!pushConfigured() || local.time < "06:30" || local.time >= "21:00") return;
  const plan = ttDay({ days }, local.date), shifts: { word: string; was: string; now: string }[] = [];
  for (const [word, date] of [["today", local.date], ["tomorrow", addDays(local.date, 1)]]) {
    const x = dayShift(tt.days, days, date);
    // Dnešek, který už skončil, nikoho nezajímá
    if (x && !(word === "today" && plan.to && plan.to <= local.time)) shifts.push({ word, ...x });
  }
  if (!shifts.length) return;
  const { data: kid } = await db.from("children").select("*").eq("id", tt.child_id).maybeSingle();
  if (!kid) return;
  const fams = [kid.family_id, ...((await db.from("child_shares").select("family_id").eq("child_id", tt.child_id)).data || []).map((x) => x.family_id)].filter(Boolean);
  const { data: members } = fams.length ? await db.from("family_members").select("user_id,role").in("family_id", fams) : { data: null };
  const users = members ? members.filter((m) => m.role !== "read").map((m) => m.user_id as string) : [kid.user_id as string];
  for (const id of new Set(users)) {
    if ((await modsOffOf(db, id)).includes("tt")) continue; // Rozvrh si vypnul v Nastavení
    const { data: prof } = await db.from("profiles").select("lang").eq("id", id).maybeSingle();
    const lang = normLang(prof?.lang), [seen] = await kidsAsSeenBy(db, id, [kid as Kid], lang);
    const free = dictText(lang, "tt.free");
    await sendToUser(db, id, { title: dictText(lang, "tt.pushT", seen.name), tag: "tt-" + tt.child_id, url: "/?go=timetable",
      body: shifts.map((x) => dictText(lang, "tt.pushB", dictText(lang, x.word), x.now || free, x.was || free)).join("\n") });
  }
}

// ---------- souhrny a dotazy ----------
/** Prázdniny a svátky dítěte v daný den: název, nebo "". Kalendář je český, jinde jen když má rodina vybraný okres. */
export function freeName(date: string, lang: Lang, base: string, own?: string | null) {
  if (!["cs", "sk"].includes(lang) && !isDistrict(base) && !own) return "";
  const d = memberDistrict(base === "off" ? "none" : base, own || "");
  const x = holidaysBetween(date, date, d)[0];
  return x ? holidayName(x.key, lang) : "";
}
type SickItem = { kind?: string | null; child_id: string | null; also_ids?: string[] | null; due_date: string; end_date?: string | null };
const sickOn = (items: SickItem[], id: string, day: string) => items.some((i) => i.kind === "sick" && (i.child_id === id || i.also_ids?.includes(id)) && i.due_date && i.due_date <= day && (i.end_date || i.due_date) >= day);

/** Řádky rozvrhu do souhrnu. Večer každé dítě na zítra i s věcmi s sebou, ráno jen to, co se dnes proti stálému rozvrhu změnilo. */
export async function digestLines(db: SupabaseClient, kids: Kid[], items: SickItem[], lang: Lang, base: string) {
  const none = { morning: () => [] as string[], evening: () => [] as string[] };
  if (!kids.length) return none;
  const { data, error } = await db.from("timetables").select("*").in("child_id", kids.map((k) => k.id));
  if (error || !data?.length) return none;
  const by = new Map((data as Timetable[]).map((x) => [x.child_id, x]));
  const row = (day: string, morning: boolean) => kids.flatMap((k) => {
    const tt = by.get(k.id);
    if (!tt || sickOn(items, k.id, day)) return [];
    const d = ttDay(tt, day, freeName(day, lang, base, k.district));
    if (morning) {
      const usual = ttDay({ hours: tt.hours, lessons: tt.lessons }, day);
      if (!d.live || d.off || !usual.from || (d.from === usual.from && d.to === usual.to)) return [];
      return ["· " + k.name + ": " + (d.from ? d.from + "–" + d.to : dictText(lang, "tt.free"))];
    }
    if (!d.from) return [];
    const work = workOn(tt, day).map((w) => dictText(lang, w.k === "test" ? "tt.test" : "tt.hw") + (w.s ? ": " + w.s : "")).join(", ");
    const things = bringOn(tt, d).map((x) => x.what).join(", ");
    return ["· " + k.name + ": " + d.from + "–" + d.to + (things ? " · " + things : "") + (work ? " · " + work : "")];
  });
  return { morning: (day: string) => row(day, true), evening: (day: string) => row(day, false) };
}

/** Rozvrhy dětí na dva týdny jako krátké řádky pro odpovědi AI (Zeptat se, WhatsApp). */
export async function timetableLines(db: SupabaseClient, userId: string, nameOf: Map<string, string>, today: string, lang: Lang, base: string) {
  const access = await accessFor(db, userId), ids = [...nameOf.keys()].filter((id) => seesMember(access, id));
  if (!ids.length) return [];
  const { data, error } = await db.from("timetables").select("*").in("child_id", ids);
  if (error || !data?.length) return [];
  const { data: kids } = await db.from("children").select("*").in("id", ids);
  const out: string[] = [];
  for (const tt of data as Timetable[]) for (let k = 0; k < 14; k++) {
    const date = addDays(today, k), d = ttDay(tt, date, freeName(date, lang, base, (kids as Kid[] | null)?.find((x) => x.id === tt.child_id)?.district));
    if (!d.lessons.length && !d.off) continue;
    const l = d.lessons.map((x) => (x.n ? x.n + ". " : "") + x.from + " " + x.s + (x.c === "x" ? " ODPADÁ" : x.c === "c" ? " změna" : ""));
    const things = bringOn(tt, d).map((x) => x.s + ": " + x.what);
    out.push([date, nameOf.get(tt.child_id), d.off ? "volno (" + d.off + ")" : d.from ? "vyučování " + d.from + "–" + d.to : "bez vyučování", l.join(", "), things.length ? "s sebou " + things.join(", ") : "",
      workOn(tt, date).map((w) => (w.k === "test" ? "písemka " : "domácí úkol ") + [w.s, w.x].filter(Boolean).join(": ")).join("; ")].filter(Boolean).join(" | "));
  }
  return out;
}
