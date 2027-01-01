// Hlídač termínů na serveru: jednou denně založí úkol k dokladu, kterému se blíží konec platnosti, a k blízkému termínu u lékaře,
// i když aplikaci nikdo neotevřel. Pravidla jsou v lib/hlidac.js, sdílí je i aplikace.
import type { SupabaseClient } from "@supabase/supabase-js";
import { fullModules, paidPlan } from "@/lib/lojzik";
import { modulesOpen } from "@/lib/open-modules";
import { DOC_REMIND, docNamed, docTask, docTaskKey, docTaskMade, isCycle, isHouse } from "@/lib/hlidac.js";
import { addMonthsIso } from "@/lib/car.js";
import { normLang, numDate } from "@/lib/i18n-server";
import { dictText } from "@/lib/i18n-dict";

export type Doc = { id: string; user_id: string; child_id: string; family_id: string | null; kind: string; title: string; valid_until: string; remind_months: number; task: string };
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
/** Od kterého tarifu je Hlídač termínů (2 = Zlatá klasika, uživatel 29. 12. 2026; do té doby byl zdarma) */
export const DOCS_TIER = 2;
/** Smí účet termíny přidávat a měnit? Po konci tarifu jdou uložené dál číst a mazat a připomínky k nim chodí. */
export async function docsFor(db: SupabaseClient, user: { id: string; email?: string | null }) {
  if (modulesOpen() || fullModules(user.email)) return true;
  return ((await paidPlan(db, user.id)).plan?.tier || 0) >= DOCS_TIER;
}
/** Má rodina v Hlídači něco uložené? */
export async function hasDocs(db: SupabaseClient, userId: string) {
  const me = await db.from("family_members").select("family_id").eq("user_id", userId).maybeSingle();
  const q = db.from("family_docs").select("id", { count: "exact", head: true }), fam = me.data?.family_id as string | undefined;
  const r = await (fam ? q.eq("family_id", fam) : q.eq("user_id", userId));
  return !r.error && (r.count || 0) > 0;
}

/** Tabulka ještě není (SQL nespuštěné) */
const missing = (e: { code?: string } | null) => e?.code === "42P01" || e?.code === "PGRST205";

export async function remindDocs(db: SupabaseClient, today: string) {
  let made = 0;
  for (let from = 0; ; from += 1000) {
    const r = await db.from("family_docs").select("*").gt("remind_months", 0)
      .lte("valid_until", addMonthsIso(today, Math.max(...DOC_REMIND) + 1)).order("id").range(from, from + 999);
    if (r.error) { if (missing(r.error)) return { made }; throw new Error("docs load failed: " + r.error.message); }
    for (const d of (r.data || []) as Doc[]) {
      if (docTaskMade(d)) continue;
      const plan = docTask(d, today);
      if (plan && await makeTask(db, d, plan.date)) made++;
    }
    if ((r.data || []).length < 1000) return { made };
  }
}

export async function makeTask(db: SupabaseClient, d: Doc, date: string) {
  const [prof, kid, me] = await Promise.all([
    db.from("profiles").select("lang").eq("id", d.user_id).maybeSingle(),
    db.from("children").select("*").eq("id", d.child_id).maybeSingle(),
    db.from("family_members").select("self_child_id").eq("user_id", d.user_id).maybeSingle(),
  ]);
  if (kid.error || !kid.data) return false;
  const lang = normLang(prof.data?.lang), self = (me.data?.self_child_id as string | null) || "";
  // Úkol patří dospělému, kterému doklad končí; u dítěte tomu, kdo doklad zapsal
  const own = kid.data.adult === true || d.child_id === self;
  const who = own ? d.child_id : self || d.child_id;
  const id = uid(), key = docTaskKey(id, d);
  // Nejdřív značka u dokladu (jen když ji mezitím nezapsala aplikace), pak úkol: nikdy nevzniknou dva
  const mark = await db.from("family_docs").update({ task: key }).eq("id", d.id).eq("task", d.task).eq("valid_until", d.valid_until).select("id");
  if (mark.error || !mark.data?.length) return false;
  const care = isCycle(d), house = isHouse(d);
  const what = care ? (docNamed(d) ? d.title : dictText(lang, "hl.k." + d.kind)) : docNamed(d) ? dictText(lang, "hl.t.other", d.title) : dictText(lang, "hl.t." + d.kind);
  const ins = await db.from("items").insert({
    id, user_id: d.user_id, child_id: who, type: "ukol", title: (what + (who === d.child_id || house ? "" : " (" + kid.data.name + ")")).slice(0, 140),
    note: dictText(lang, house ? "hl.d.note" : care ? "hl.h.note" : "hl.t.note", numDate(d.valid_until, lang)), due_date: date, end_date: date, due_time: "", end_time: "", place: "", done: false,
    source: dictText(lang, "hl.title"), skip_dates: [], created_ms: Date.now(), parent_id: "", source_id: null, repeat_rule: "", repeat_until: "",
  }, { defaultToNull: false });
  if (!ins.error) return true;
  console.error("doc task failed", ins.error.message);
  await db.from("family_docs").update({ task: d.task }).eq("id", d.id).eq("task", key);
  return false;
}

/** Zrušení účtu: doklady rodiny převzít na dospělého, který zůstává (jinak zmizí s účtem) */
export async function handDocs(db: SupabaseClient, from: string, to: string, family: string) {
  const r = await db.from("family_docs").update({ user_id: to }).eq("user_id", from).eq("family_id", family);
  if (r.error && !missing(r.error)) { console.error("docs handover failed", r.error.message); return false; }
  return true;
}
