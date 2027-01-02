// Modul Auto (od tarifu Zlatá klasika, uživatel 17. 12. 2026): auta rodiny a servisní kniha (supabase/auto.sql).
// AI při čtení zprávy (lib/extract.ts, pole car) pozná doklad ze servisu, pneuservisu, STK, pojištění, dálniční známku
// nebo fotku tachometru a uloží ji sem jako záznam servisní knihy. Připomínky (STK, olej, přezutí, fotka tachometru)
// jsou obyčejné úkoly a zakládá je aplikace (lib/aloiz-app.js, carSync) a jednou denně server (remindCars), když ji nikdo neotevře. Čtení stojí Lojzíka jako každá jiná zpráva.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { FoundCar, KnownCar } from "@/lib/extract";
import { fullModules, paidPlan } from "@/lib/lojzik";
import { modulesOpen } from "@/lib/open-modules";
import { CAR_TASKS, carReminders, carTaskLocal, carTaskText, newTaskDate, plateKey, readTaskLink, reminderAgain, taskLink, taskUpdate, wantNow } from "@/lib/car.js";
import { allDictTexts, dictText, LANG_LIST } from "@/lib/i18n-dict";
import { normLang, numDate, type Lang } from "@/lib/i18n-server";
import { rowsIn } from "@/lib/rows";

/** Od kterého tarifu je modul Auto (2 = Zlatá klasika, 3 = Jedu bomby) */
export const CAR_TIER = 2;

/** Smí účet používat Auto? Správci, UNLIMITED_EMAILS, zkoušející z CAR_EMAILS (Vercel) a tarif Zlatá klasika a vyšší (i rodinný od někoho z rodiny). */
export async function carFor(db: SupabaseClient, user: { id: string; email?: string | null }) {
  if (modulesOpen() || fullModules(user.email)) return true;
  const list = (process.env.CAR_EMAILS || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (user.email && list.includes(user.email.toLowerCase())) return true;
  const p = (await paidPlan(db, user.id)).plan;
  return !!p && p.tier >= CAR_TIER;
}

async function familyOf(db: SupabaseClient, userId: string) {
  const fam = await db.from("family_members").select("family_id").eq("user_id", userId).maybeSingle();
  return (fam.data?.family_id as string | undefined) || "";
}

/** Auta rodiny (pro AI). Bez tabulky (SQL nespuštěné) null = auta se nečtou. */
export async function familyCars(db: SupabaseClient, userId: string): Promise<KnownCar[] | null> {
  const fam = await familyOf(db, userId);
  // VIN jen se spuštěným auto-vin.sql
  const sel = (cols: string) => { const q = db.from("cars").select(cols); return fam ? q.eq("family_id", fam) : q.eq("user_id", userId); };
  let r = await sel("id,name,plate,model,dash,vin");
  if (r.error) r = await sel("id,name,plate,model,dash");
  if (r.error) return null;
  return ((r.data || []) as unknown as Record<string, string>[]).map((c) => ({ id: c.id, name: c.name || "", plate: c.plate || "", model: c.model || "", dash: c.dash || "", vin: c.vin || "" }));
}

/** Má rodina uložené auto? Po skončení tarifu zůstane ke čtení. */
export async function hasCars(db: SupabaseClient, userId: string) {
  const fam = await familyOf(db, userId);
  const q = db.from("cars").select("id", { count: "exact", head: true });
  const r = await (fam ? q.eq("family_id", fam) : q.eq("user_id", userId));
  return !r.error && (r.count || 0) > 0;
}

/** Uloží nalezené záznamy do servisní knihy. Auto: podle AI, podle SPZ, jediné auto rodiny; když rodina auto nemá,
 *  založí ho; když jich má víc a není jasné které, uloží bez auta a aplikace se zeptá. Vrací počet uložených. */
export async function saveCarEntries(db: SupabaseClient, userId: string, list: FoundCar[], cars: KnownCar[], sourceId: string | null, mode: "direct" | "dot" | "approval" = "dot") {
  let saved = 0;
  const known = [...cars];
  for (const c of list) {
    let id = c.carId;
    if (!id && c.vin) id = known.find((k) => k.vin && k.vin === c.vin)?.id || "";
    if (!id && c.plate) id = known.find((k) => k.plate && plateKey(k.plate) === plateKey(c.plate))?.id || "";
    if (!id && known.length === 1) id = known[0].id;
    if (!id && !known.length) {
      const name = c.model || c.plate || "Auto";
      const base = { user_id: userId, name: name.slice(0, 60), plate: c.plate, model: c.model, dash: c.dash };
      let ins = await db.from("cars").insert({ ...base, vin: c.vin, made: c.carYear, bought: c.carBought || null }).select("id").single();
      if (ins.error) ins = await db.from("cars").insert(base).select("id").single(); // bez auto-vin.sql
      if (ins.error) { console.error("car create failed", ins.error.message); return saved; }
      id = ins.data.id as string;
      known.push({ id, name, plate: c.plate, model: c.model, dash: c.dash, vin: c.vin });
    }
    const info: Record<string, unknown> = {};
    if (c.tireSize) info.tireSize = c.tireSize;
    if (c.tireYear) info.tireYear = c.tireYear;
    if (c.stkUntil) info.stkUntil = c.stkUntil;
    if (c.validUntil) info.validUntil = c.validUntil;
    if (c.plate) info.plate = c.plate;
    if (c.part) info.part = c.part;
    if (c.vin) info.vin = c.vin;
    if (c.carYear) info.carYear = c.carYear;
    if (c.carBought) info.carBought = c.carBought;
    if (c.model) info.model = c.model;
    if (c.kind === "tank") { info.unit = c.fuelUnit; if (c.liters) info.liters = c.liters; if (c.notFull) info.full = false; }
    const row = {
      user_id: userId, car_id: id || null, source_id: sourceId, kind: c.kind, oil: c.oil, day: c.date || null, km: c.km,
      title: c.title, price: c.kind === "km" ? null : c.price, currency: c.currency, shop: c.shop, web: c.shopDomain, phone: c.shopPhone,
      address: c.shopAddress, season: c.season, info, dash: c.dash,
    };
    // Ke kontrole (sloupec checked z auto-kontrola.sql); bez něj se uloží po staru
    let r = await db.from("car_log").insert({ ...row, checked: mode === "direct", approval_required: mode === "approval" });
    if (r.error?.message.includes("approval_required")) {
      console.error("car_log approval column missing", r.error.message);
      continue;
    }
    if (r.error) r = await db.from("car_log").insert({ ...row, checked: mode === "direct" });
    if (r.error) r = await db.from("car_log").insert(row);
    if (r.error) { console.error("car_log save failed", r.error.message); continue; }
    saved++;
    if (id) await applyToCar(db, id, c, known);
  }
  return saved;
}

/** Co ze záznamu platí pro auto samotné: příští STK, konec pojištění a známky, nové pneumatiky, SPZ, model, palubní deska */
async function applyToCar(db: SupabaseClient, id: string, c: FoundCar, known: KnownCar[]) {
  const cur = await db.from("cars").select("*").eq("id", id).maybeSingle();
  if (cur.error || !cur.data) return;
  const car = cur.data;
  const patch: Record<string, unknown> = {};
  if (c.kind === "stk" && c.stkUntil && (!car.stk_until || c.stkUntil > car.stk_until)) patch.stk_until = c.stkUntil;
  if (c.kind === "pojisteni" && c.validUntil && (!car.ins_until || c.validUntil > car.ins_until)) patch.ins_until = c.validUntil;
  if (c.kind === "znamka" && c.validUntil && (!car.vig_until || c.validUntil > car.vig_until)) patch.vig_until = c.validUntil;
  if (c.kind === "pneu" && (c.season === "summer" || c.season === "winter")) {
    const tires = { ...(car.tires || {}) };
    tires[c.season] = { ...(tires[c.season] || {}), bought: c.date || "", shop: c.shop, ...(c.tireSize ? { size: c.tireSize } : {}), ...(c.tireYear ? { dot: c.tireYear } : {}), depth: null };
    patch.tires = tires;
  }
  if (!car.plate && c.plate) patch.plate = c.plate;
  if (!car.model && c.model) patch.model = c.model;
  // VIN, rok výroby a koupě (sloupce z auto-vin.sql): doplní se, jen když ještě nejsou
  if ("vin" in car && !car.vin && c.vin) patch.vin = c.vin;
  if ("made" in car && !car.made && c.carYear) patch.made = c.carYear;
  if ("bought" in car && !car.bought && c.carBought) patch.bought = c.carBought;
  // Palubní deska: podle ní AI pozná auto z příští fotky tachometru (uživatel 17. 12.: „příště se ptát nebude“)
  if (!car.dash && c.dash) patch.dash = c.dash;
  if (!Object.keys(patch).length) return;
  await db.from("cars").update(patch).eq("id", id);
  const k = known.find((x) => x.id === id);
  if (k && patch.dash) k.dash = String(patch.dash);
  if (k && patch.vin) k.vin = String(patch.vin);
}

/** Smí účet měnit auta? Poslední známý stav pro databázi (tabulka module_access). Bez spuštěného SQL se nic neděje. */
export async function rememberCarAccess(db: SupabaseClient, userId: string, car: boolean) {
  const { error } = await db.from("module_access").upsert({ user_id: userId, car, checked_at: new Date().toISOString() });
  if (error && !["42P01", "PGRST205"].includes(error.code || "")) console.error("car access", error.message);
}

const txt = (lang: string, key: string, ...args: (string | number)[]) => dictText(lang as Lang, key, ...args);
const day = (lang: string, d: string) => numDate(d, lang as Lang);
type Task = { id: string; title: string; note: string; due_date: string; done: boolean; done_at?: string | null; source: string; remind?: string | null };
/** Úkol auta v jazyce čtenáře (upozornění). Ostatní záznamy vrátí beze změny. */
export function localTask<T extends { title: string; due_date: string; source?: string; note?: string }>(it: T, lang: Lang): T {
  if (!it.source || !allDictTexts("car.title").includes(it.source)) return it;
  return { ...it, title: carTaskLocal({ title: it.title, note: "", date: it.due_date, source: it.source }, lang, LANG_LIST, txt, day).title };
}

/** Jednou denně: připomínky aut i u lidí, kteří aplikaci neotevřeli. Stejná pravidla jako carSync v aplikaci. */
export async function remindCars(db: SupabaseClient, today: string) {
  let made = 0, changed = 0;
  for (let from = 0; ; from += 500) {
    const r = await db.from("cars").select("*").order("id").range(from, from + 499);
    if (r.error) { if (["42P01", "PGRST205"].includes(r.error.code || "")) return { made, changed }; throw new Error("cars load failed: " + r.error.message); }
    const cars = r.data || [];
    const logs = await rowsIn<Record<string, unknown>>(cars.map((c) => c.id as string), (part, a, b) => db.from("car_log").select("id,car_id,kind,day,km,oil,season").in("car_id", part).order("id").range(a, b));
    const ids = cars.flatMap((c) => Object.values(c.tasks || {}).map((x) => readTaskLink(x).id)).filter(Boolean);
    const tasks = new Map((await rowsIn<Task>(ids, (part, a, b) => db.from("items").select("*").in("id", part).order("id").range(a, b))).map((t) => [t.id, t]));
    for (const car of cars) {
      try { const n = await remindCar(db, car, logs.filter((l) => l.car_id === car.id), tasks, today); made += n.made; changed += n.changed; }
      catch (e) { console.error("car remind failed", e instanceof Error ? e.message : e); }
    }
    if (cars.length < 500) return { made, changed };
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function remindCar(db: SupabaseClient, car: Record<string, any>, logs: Record<string, unknown>[], tasks: Map<string, Task>, today: string) {
  const rem = carReminders(car, logs, today) as unknown as Record<string, { date: string; from: string; cycle: string; remind?: string } | null>;
  const old = (car.tasks || {}) as Record<string, string>, next = { ...old };
  const add: Record<string, unknown>[] = [], edit: { id: string; patch: Record<string, string> }[] = [];
  let who = "", lang: Lang = "cs";
  const owner = async () => {
    if (who) return true;
    const [prof, me] = await Promise.all([db.from("profiles").select("lang").eq("id", car.user_id).maybeSingle(), db.from("family_members").select("self_child_id").eq("user_id", car.user_id).maybeSingle()]);
    who = (me.data?.self_child_id as string | null) || ""; lang = normLang(prof.data?.lang);
    // Kdo si v aplikaci ještě nezvolil „Já“: první člen rodiny
    if (!who) who = ((await db.from("children").select("id").eq("user_id", car.user_id).order("created_at").limit(1).maybeSingle()).data?.id as string) || "";
    return !!who;
  };
  for (const key of CAR_TASKS) {
    const link = readTaskLink(old[key]), want = rem[key] && wantNow(key, rem[key], link), task = link.id ? tasks.get(link.id) : undefined;
    // Zbytečný úkol uklidí aplikace; server jen přidává a posouvá
    if (!want || !(await owner())) continue;
    const text = carTaskText(key, want, car.name || txt(lang, "car.defName"), lang, txt, day, (n: number) => Number(n).toLocaleString(lang));
    if (task && !task.done) {
      const mine = carTaskLocal({ title: task.title, note: task.note || "", date: task.due_date, source: task.source }, lang, LANG_LIST, txt, day);
      const p = taskUpdate({ id: task.id, date: task.due_date, title: mine.title, note: mine.note, remind: task.remind || "" }, want, link, text.title, text.note) as Record<string, string> | null;
      if (p) { const { date, ...rest } = p; edit.push({ id: task.id, patch: { ...rest, ...(date ? { due_date: date, end_date: date } : {}) } }); }
      next[key] = taskLink(task.id, want);
      continue;
    }
    if (link.id) {
      const last = task?.due_date || link.date || today, doneDay = task?.done_at ? String(task.done_at).slice(0, 10) : last < today ? last : today;
      if (!reminderAgain(key, want, link, doneDay, today)) continue;
    }
    const id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4), date = newTaskDate(key, want, link, today);
    add.push({ id, user_id: car.user_id, child_id: who, type: "ukol", title: text.title, note: text.note, due_date: date, end_date: date, due_time: "", end_time: "", place: "", done: false,
      source: txt(lang, "car.title"), skip_dates: [], created_ms: Date.now(), parent_id: "", source_id: null, repeat_rule: "", repeat_until: "", remind: want.remind || "" });
    next[key] = taskLink(id, { ...want, date });
  }
  for (const e of edit) { const r = await db.from("items").update(e.patch).eq("id", e.id).eq("done", false); if (r.error) throw new Error(r.error.message); }
  if (JSON.stringify(next) !== JSON.stringify(old)) {
    // Nejdřív odkaz u auta (jen když ho mezitím nezapsala aplikace), pak úkol: nikdy nevzniknou dva
    const mark = await db.from("cars").update({ tasks: next }).eq("id", car.id).eq("tasks", JSON.stringify(old)).select("id");
    if (mark.error) throw new Error(mark.error.message);
    if (!mark.data?.length) return { made: 0, changed: edit.length };
    if (add.length) {
      const ins = await db.from("items").insert(add, { defaultToNull: false });
      if (ins.error) { await db.from("cars").update({ tasks: old }).eq("id", car.id).eq("tasks", JSON.stringify(next)); throw new Error(ins.error.message); }
    }
  }
  return { made: add.length, changed: edit.length };
}
