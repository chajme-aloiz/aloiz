// Návyky na serveru: příznaky pro aplikaci, připomínky a večerní řádek, Hotovo z upozornění, zápis větou a předání při zrušení účtu.
// Zápisy a výpočty dělá aplikace podle lib/habits.js, k tabulkám ji pouští databáze (supabase/navyky.sql).
import type { SupabaseClient } from "@supabase/supabase-js";
import { HABIT_TIER, byPeriod, ended, goalOf, isDone, periodOf, periodState, waiting } from "@/lib/habits.js";
import { schoolOff, memberDistrict } from "@/lib/holidays.js";
import { fullModules, paidPlan } from "@/lib/lojzik";
import { modulesOpen } from "@/lib/open-modules";
import { accessFor, scopeOf, seesMember } from "@/lib/family";
import { habitNote, parseSnooze, type Note, type SchoolLines } from "@/lib/notify";
import { dictText } from "@/lib/i18n-dict";
import type { Lang } from "@/lib/i18n-server";

export type Habit = {
  id: string; user_id: string; family_id: string | null; child_id: string; name: string; kind: "done" | "count" | "limit"; target: number; unit: string;
  freq: "day" | "days" | "school" | "week" | "month"; days: number[]; times: number; start_day: string; end_day: string | null; remind: string; is_private: boolean;
};
type Rec = { habit_id: string; day: string; n: number; skip: boolean };
type Recs = Map<string, { n: number; skip: boolean }>;
/** Tabulka ještě není (SQL nespuštěné) */
const missing = (e: { code?: string } | null) => e?.code === "42P01" || e?.code === "PGRST205";

/** habits = modul ukázat, habitsAdd = smí měnit. Bez tabulek nic; po konci tarifu zůstane uložené ke čtení. */
export async function habitFlags(db: SupabaseClient, userId: string, paid: boolean) {
  const me = await db.from("family_members").select("family_id").eq("user_id", userId).maybeSingle();
  const fam = me.data?.family_id as string | undefined;
  const q = db.from("habits").select("id", { count: "exact" }).or("is_private.eq.false,user_id.eq." + userId).limit(1);
  const r = await (fam ? q.eq("family_id", fam) : q.eq("user_id", userId));
  if (r.error) return {};
  return paid ? { habits: true, habitsAdd: true } : (r.count || 0) > 0 ? { habits: true } : {};
}
/** Má účet Návyky v tarifu? */
export async function habitsPaid(db: SupabaseClient, user: { id: string; email?: string | null }) {
  if (modulesOpen() || fullModules(user.email)) return true;
  return ((await paidPlan(db, user.id)).plan?.tier || 0) >= HABIT_TIER;
}

// ---------- co se nepočítá ----------
type SickItem = { kind?: string | null; child_id?: string | null; also_ids?: string[] | null; due_date?: string | null; end_date?: string | null };
const ctxOf = (items: SickItem[], child: string, district: string) => ({
  sick: (d: string) => items.some((i) => i.kind === "sick" && (i.child_id === child || i.also_ids?.includes(child)) && !!i.due_date && i.due_date <= d && (i.end_date || i.due_date) >= d),
  off: (d: string) => schoolOff(d, district),
});
async function recsOf(db: SupabaseClient, habits: Habit[], today: string) {
  const by = new Map<string, Recs>(habits.map((h) => [h.id, new Map()]));
  if (!habits.length) return by;
  // Stačí od začátku týdne nebo měsíce, do kterého dnešek patří
  const since = habits.map((h) => periodOf(h, today)[0]).sort()[0];
  const { data, error } = await db.from("habit_days").select("habit_id,day,n,skip").in("habit_id", habits.map((h) => h.id)).gte("day", since).lte("day", today).limit(5000);
  if (error) throw new Error("habit days failed: " + error.message);
  for (const r of (data || []) as Rec[]) by.get(r.habit_id)!.set(r.day, r);
  return by;
}

// ---------- upozornění ----------
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
/** Návyky, kterým právě přišel čas připomínky (okno pokryje zpoždění plánovače). */
export const habitsDue = (list: Habit[], local: { date: string; time: string }, windowMin = 20) =>
  list.filter((h) => { if (!h.remind || h.kind === "limit" || ended(h, local.date)) return false; const d = minutes(local.time) - minutes(h.remind); return d >= 0 && d < windowMin; });

/** Co k návyku napsat do připomínky: kolik už je a kolik zbývá. */
function bodyOf(h: Habit, recs: Recs, today: string, ctx: ReturnType<typeof ctxOf>, lang: Lang) {
  if (h.kind === "count") return dictText(lang, "hb.of", recs.get(today)?.n || 0, goalOf(h), h.unit);
  if (byPeriod(h)) { const p = periodState(h, recs, today, today, ctx); return dictText(lang, h.freq === "week" ? "hb.weekOf" : "hb.monthOf", p.done, p.need); }
  return dictText(lang, "hb.notYet");
}

/**
 * Připomínky a večerní řádek jednoho člověka. due = návyky, kterým přišel čas, woken = klíče odložených upozornění.
 * Připomíná se tomu, kdo návyk založil, a jen dokud není pro dnešek splněno.
 */
export async function habitsNow(db: SupabaseClient, input: {
  habits: Habit[]; due: Habit[]; woken: string[]; evening: boolean; kids: { id: string; name: string; self?: boolean; district?: string | null }[];
  items: SickItem[]; today: string; lang: Lang; district: string;
}): Promise<{ notes: Note[]; snoozed: Note[]; evening?: SchoolLines }> {
  const { due, woken, kids, items, today, lang } = input;
  const mine = input.habits.filter((h) => kids.some((k) => k.id === h.child_id));
  const recs = await recsOf(db, mine, today);
  const kidOf = (h: Habit) => kids.find((k) => k.id === h.child_id)!;
  const ctx = (h: Habit) => ctxOf(items, h.child_id, memberDistrict(input.district, kidOf(h).district || ""));
  const open = (h: Habit) => waiting(h, recs.get(h.id)!, today, ctx(h));
  const label = (h: Habit) => (kidOf(h).self ? "" : kidOf(h).name + ": ") + h.name;
  const note = (h: Habit, key: string) => habitNote(h.id, today, key, label(h), bodyOf(h, recs.get(h.id)!, today, ctx(h), lang));
  const late = woken.flatMap((key) => { const s = parseSnooze(key), h = s && mine.find((x) => x.id === s.item); return h && open(h) ? [note(h, key)] : []; });
  // Večer jedním řádkem, co na dnešek ještě chybí; kdo má vlastní připomínku později, toho ještě nehlásit
  const left = input.evening ? mine.filter(open) : [];
  return {
    notes: due.filter((h) => mine.includes(h) && open(h)).map((h) => note(h, `habit:${h.id}:${today}:${h.remind}`)), snoozed: late,
    ...(left.length ? { evening: { head: dictText(lang, "hb.eveH").toLocaleUpperCase(lang), morning: () => [], evening: () => ["· " + left.slice(0, 6).map(label).join(", ") + (left.length > 6 ? " +" + (left.length - 6) : "")] } } : {}),
  };
}

/** Hotovo přímo v upozornění: den se zapíše jako splněný. */
export async function markHabitDone(db: SupabaseClient, userId: string, id: string, day: string): Promise<"ok" | "gone" | "db"> {
  const scope = await scopeOf(db, userId);
  const { data: h, error } = await db.from("habits").select("*").eq("id", id).eq(scope.col, scope.val).maybeSingle();
  if (error) { console.error("habit done", error.message); return "db"; }
  if (!h || h.kind === "limit" || (h.is_private && h.user_id !== userId)) return "gone";
  const old = await db.from("habit_days").select("n").eq("habit_id", id).eq("day", day).maybeSingle();
  if (isDone(h, old.data)) return "ok";
  const r = await db.from("habit_days").upsert({ user_id: userId, family_id: h.family_id, habit_id: id, day, n: goalOf(h), skip: false }, { onConflict: "habit_id,day" });
  if (r.error) { console.error("habit done", r.error.message); return "db"; }
  return "ok";
}

// ---------- zápis větou ----------
/** Návyky, do kterých smí člověk zapsat větou: svoje a dětí. null = účet je v tarifu nemá nebo žádné nejsou. */
export async function habitsFor(db: SupabaseClient, profile: { id: string; email?: string | null }, self: string, kids: { id: string; adult?: boolean }[], today: string): Promise<Habit[] | null> {
  if (!await habitsPaid(db, profile)) return null;
  const [scope, access] = await Promise.all([scopeOf(db, profile.id), accessFor(db, profile.id)]);
  if (!access.full) return null;
  const { data, error } = await db.from("habits").select("*").eq(scope.col, scope.val).order("created_at").limit(200);
  if (error) { if (!missing(error)) console.error("habits failed", error.message); return null; }
  const list = ((data || []) as Habit[]).filter((h) => (!h.is_private || h.user_id === profile.id) && !ended(h, today) && seesMember(access, h.child_id)
    && (h.child_id === self || kids.some((k) => k.id === h.child_id && !k.adult)));
  return list.length ? list.slice(0, 60) : null;
}
export type FoundHabit = { id: string; day: string; done: boolean; n: number; total: boolean };
/** Uloží zápisy z věty. Vrací počet a den prvního. */
export async function saveHabitDays(db: SupabaseClient, userId: string, habits: Habit[], found: FoundHabit[]) {
  let n = 0, day = "";
  for (const f of found) {
    const h = habits.find((x) => x.id === f.id);
    if (!h || f.day < h.start_day || (h.end_day && f.day > h.end_day)) continue;
    const old = await db.from("habit_days").select("n").eq("habit_id", h.id).eq("day", f.day).maybeSingle();
    if (old.error) throw new Error("habit save failed: " + old.error.message);
    const had = Number(old.data?.n) || 0;
    // „vypil jsem dvě sklenice“ přičte, „celkem 6 sklenic“ nastaví
    const next = !f.done ? 0 : h.kind === "done" ? 1 : f.n > 0 ? (f.total ? f.n : had + f.n) : h.kind === "count" ? goalOf(h) : had + 1;
    const r = await db.from("habit_days").upsert({ user_id: userId, family_id: h.family_id, habit_id: h.id, day: f.day, n: Math.min(100000, next), skip: false }, { onConflict: "habit_id,day" });
    if (r.error) throw new Error("habit save failed: " + r.error.message);
    n++; day ||= f.day;
  }
  return n ? { n, day } : undefined;
}

/** Zrušení účtu: společné návyky rodiny převzít na dospělého, který zůstává. Soukromé zmizí s účtem. */
export async function handHabits(db: SupabaseClient, from: string, to: string, family: string) {
  for (const q of [db.from("habits").update({ user_id: to }).eq("user_id", from).eq("family_id", family).eq("is_private", false),
    db.from("habit_days").update({ user_id: to }).eq("user_id", from).eq("family_id", family)]) {
    const r = await q;
    if (r.error && !missing(r.error)) { console.error("habits handover failed", r.error.message); return false; }
  }
  return true;
}
