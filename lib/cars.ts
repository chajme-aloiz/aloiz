// Modul Auto (od tarifu Zlatá klasika, uživatel 17. 12. 2026): auta rodiny a servisní kniha (supabase/auto.sql).
// AI při čtení zprávy (lib/extract.ts, pole car) pozná doklad ze servisu, pneuservisu, STK, pojištění, dálniční známku
// nebo fotku tachometru a uloží ji sem jako záznam servisní knihy. Připomínky (STK, olej, přezutí, fotka tachometru)
// jsou obyčejné úkoly a zakládá je aplikace (lib/aloiz-app.js, carSync). Čtení stojí Lojzíka jako každá jiná zpráva.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { FoundCar, KnownCar } from "@/lib/extract";
import { isAdmin } from "@/lib/link-health";
import { isReviewer } from "@/lib/review";
import { paidPlan } from "@/lib/lojzik";
import { modulesOpen } from "@/lib/open-modules";
import { plateKey } from "@/lib/car.js";

/** Od kterého tarifu je modul Auto (2 = Zlatá klasika, 3 = Jedu bomby) */
export const CAR_TIER = 2;

/** Smí účet používat Auto? Správci, zkoušející z CAR_EMAILS (Vercel) a tarif Zlatá klasika a vyšší (i rodinný od někoho z rodiny). */
export async function carFor(db: SupabaseClient, user: { id: string; email?: string | null }) {
  if (modulesOpen() || isAdmin(user.email) || isReviewer(user.email)) return true;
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
