// Účtenky a hlídání záruk (první verze 15. 12. 2026): správci a všechny placené tarify (receiptsFor).
// AI při čtení zprávy (lib/extract.ts, pole receipts) pozná doklad o nákupu. Uloží se do tabulky receipts
// (supabase/uctenky.sql) s odkazem na zdroj (fotka, PDF, e-mail). U věcí se zárukou vznikne obyčejný Úkol
// „Končí záruka: …“ měsíc před koncem záruky. Zdroj účtenky se nešifruje klíčem v zařízení (sources.keep_open),
// aby ho otevřela celá rodina na kterémkoli zařízení i po letech, a úklid zdrojů (lib/source-cleanup.ts) ho nemaže.
// Čtení účtenky stojí jednoho Lojzíka jako každá jiná zpráva (strhne se v lib/ingest.ts).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { FoundReceipt } from "@/lib/extract";
import { isAdmin } from "@/lib/link-health";
import { isReviewer } from "@/lib/review";
import { paidPlan } from "@/lib/lojzik";
import { RC, numDate, money, type Lang } from "@/lib/i18n-server";

/** Zákonná záruka pro spotřebitele v ČR, když doklad neuvádí delší */
export const DEFAULT_WARRANTY_MONTHS = 24;
/** Kolik dní před koncem záruky se objeví úkol */
export const WARN_DAYS = 30;

/** Kdo má účtenky zapnuté. Zatím správci a zkušební uživatelé z proměnné RECEIPTS_EMAILS (e-maily oddělené čárkou,
 *  ve Vercelu, ať nejsou ve veřejném kódu); později placené tarify. */
export function receiptsOn(email?: string | null) {
  if (isAdmin(email) || isReviewer(email)) return true;
  const list = (process.env.RECEIPTS_EMAILS || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
  return !!email && list.includes(email.toLowerCase());
}

/** Smí účet přidávat účtenky? Správci, RECEIPTS_EMAILS a každý s placeným tarifem (vlastním, nebo rodinným
 *  od někoho z rodiny). Po skončení tarifu už uložené účtenky zůstanou ke čtení, nové se nečtou. */
export async function receiptsFor(db: SupabaseClient, user: { id: string; email?: string | null }) {
  if (receiptsOn(user.email)) return true;
  return !!(await paidPlan(db, user.id)).plan;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
/** Datum o n měsíců později (31. 1. + 1 měsíc = 28./29. 2.) */
export function addMonths(date: string, n: number) {
  const [y, m, d] = date.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return iso(new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))));
}
export function addDaysIso(date: string, n: number) {
  const [y, m, d] = date.split("-").map(Number);
  return iso(new Date(Date.UTC(y, m - 1, d + n)));
}

/** Konec záruky (nebo "" u nákupu bez záruky nebo bez data) */
export function warrantyUntil(r: Pick<FoundReceipt, "date" | "warranty" | "warrantyMonths">) {
  if (!r.warranty || !r.date) return "";
  return addMonths(r.date, r.warrantyMonths || DEFAULT_WARRANTY_MONTHS);
}

/** Den, kdy má být úkol „Končí záruka“: měsíc před koncem, u starší účtenky aspoň dnes. Prázdné = záruka už skončila. */
export function warnDay(until: string, today: string) {
  if (!until || until < today) return "";
  const d = addDaysIso(until, -WARN_DAYS);
  return d < today ? today : d;
}

/** Krátký řádek pro odpověď na WhatsAppu nebo v e-mailu */
export function receiptLine(r: FoundReceipt, lang: Lang = "cs") {
  const until = warrantyUntil(r);
  return "• " + [r.shop, r.product, money(r.total, r.currency, lang), r.date ? numDate(r.date, lang) : "", until ? RC[lang].until(numDate(until, lang)) : ""].filter(Boolean).join(", ");
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Uloží nalezené účtenky a k věcem se zárukou založí úkol. Vrací počet uložených (0, když tabulka ještě není). */
export async function saveReceipts(db: SupabaseClient, userId: string, list: FoundReceipt[], sourceId: string | null, ownerChildId: string, today: string, lang: Lang = "cs", mode: "direct" | "dot" | "approval" = "dot") {
  let saved = 0;
  for (const r of list) {
    const until = warrantyUntil(r);
    const day = warnDay(until, today);
    let taskId = "";
    if (day && ownerChildId) {
      const id = uid();
      const what = r.product || r.shop || RC[lang].purchase;
      const ins = await db.from("items").insert({
        id, user_id: userId, child_id: ownerChildId, type: "ukol", title: RC[lang].task(what).slice(0, 140),
        due_date: day, due_time: "", end_date: day, end_time: "", place: "",
        note: [cap(RC[lang].until(numDate(until, lang))), r.shop, money(r.total, r.currency, lang)].filter(Boolean).join(" · ").slice(0, 240),
        done: false, source: "Účtenka", repeat_rule: "", repeat_until: "", skip_dates: [], created_ms: Date.now(), parent_id: "",
        source_id: sourceId,
      }, { defaultToNull: false });
      if (ins.error) console.error("receipt task failed", ins.error.message);
      else taskId = id;
    }
    const rec: Record<string, unknown> = {
      user_id: userId, source_id: sourceId, shop: r.shop, ...(r.shopAddress ? { shop_address: r.shopAddress } : {}), ...(r.brand ? { logo: r.brand } : {}), ...(r.shopDomain ? { shop_logo: r.shopDomain } : {}), bought: r.date || null, total: r.total, currency: r.currency,
      product: r.product, lines: r.lines, warranty: r.warranty, warranty_months: r.warranty ? r.warrantyMonths || DEFAULT_WARRANTY_MONTHS : null,
      warranty_until: until || null, online: r.online, task_id: taskId,
      checked: mode === "direct", approval_required: mode === "approval",
    };
    let row = await db.from("receipts").insert(rec);
    // Bez spuštěných uctenky-adresa.sql / uctenky-logo.sql / uctenky-logo-obchod.sql: nejdřív bez loga obchodu, pak bez všech novějších sloupců
    if (row.error && "shop_logo" in rec) { const rest = { ...rec }; delete rest.shop_logo; row = await db.from("receipts").insert(rest); }
    if (row.error && ("shop_address" in rec || "logo" in rec)) { const rest = { ...rec }; delete rest.shop_address; delete rest.logo; delete rest.shop_logo; row = await db.from("receipts").insert(rest); }
    if (row.error) {
      console.error("receipt save failed", row.error.message);
      // Bez tabulky (SQL ještě nespuštěné) úkol nenecháme viset
      if (taskId) await db.from("items").delete().eq("id", taskId);
      continue;
    }
    saved++;
  }
  return saved;
}
