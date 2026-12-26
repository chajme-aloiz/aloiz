// Lojzíci: kolikrát smí uživatel použít AI (placeného Clauda). Jeden Lojzík = jedno přečtení
// (fotka, dokument, text, hlasovka, e-mail, WhatsApp) nebo jedna odpověď na dotaz. Stažení z Bakalářů nebo EduPage
// stojí nejvýš jednoho Lojzíka, a to jen když v něm AI něco najde.
//
// Nastavení na jednom místě:
//   AI_LIMIT          kolik Lojzíků za období (výchozí 4, uživatel 9. 12.)
//   AI_LIMIT_PERIOD   "month" (výchozí), "week", "day" nebo "total" (celkem, bez obnovy)
//   UNLIMITED_EMAILS  účty se stejnými limity jako správce (čárkami): Lojzíci bez omezení a moduly jako Jedu bomby, bez přístupu
//                     na /admin; totéž mají i ADMIN_EMAILS
//   tabulka ai_plans  vlastní limit jednoho účtu (od provozovatele), jinak AI_LIMIT; -1 = bez omezení
//   tabulka purchases placené tarify z Google Play (lib/plans.js, lib/play.ts); rodinný tarif = společná zásoba rodiny
//                     bonus = jednorázoví Lojzíci navíc (dárek, dokoupení), nepropadají, berou se až po měsíčních
// Dokud není spuštěné supabase/lojzici.sql, nic se nepočítá ani neomezuje.
import { createHash, createHmac, timingSafeEqual } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { TIERS, tierOf } from "@/lib/plans.js";
import { subActive } from "@/lib/play";
import { isReviewer, REVIEW_LIMIT } from "@/lib/review";

export type Period = "month" | "week" | "day" | "total";
/** Placený tarif, který účet právě má (vlastní, nebo sdílený od někoho z rodiny). */
export type Paid = { tier: number; name: string; product: string; own: boolean; family: boolean; perDay?: number; expiresAt: string | null; autoRenew: boolean | null; state: string; token?: string; yearly: boolean };
export type Quota = { unlimited: boolean; limit: number; used: number; left: number; bonus?: number; monthLeft?: number; period: Period; resetAt: string | null; on: boolean; smart?: boolean; trial?: boolean; plan?: Paid | null; dayCap?: boolean; dayLeft?: number };

/** Kolik Lojzíků má zkouška bez registrace (celkem). */
export const TRIAL_LIMIT = 1;

export class NoLojzikError extends Error {
  code = "no_lojzik" as const;
  constructor() { super("Došli Lojzíci"); }
}

const TZ = "Europe/Prague";
const list = (v?: string) => (v || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

export function defaultLimit() {
  const n = parseInt(process.env.AI_LIMIT || "", 10);
  return Number.isFinite(n) && n >= 0 ? n : 4;
}
export function period(): Period {
  const p = (process.env.AI_LIMIT_PERIOD || "").trim().toLowerCase();
  return p === "week" || p === "day" || p === "total" ? p : "month";
}
export function unlimitedEmail(email?: string | null) {
  if (!email) return false;
  return [...list(process.env.UNLIMITED_EMAILS), ...list(process.env.ADMIN_EMAILS)].includes(email.toLowerCase());
}

/** Moduly v největším rozsahu bez tarifu (Kronika s 5 fotkami, Výdaje, Účtenky, Auto…): správci, UNLIMITED_EMAILS a recenzent.
 *  Přístup na /admin s tím nesouvisí, ten hlídá jen isAdmin. */
export const fullModules = (email?: string | null) => unlimitedEmail(email) || isReviewer(email);

/** Posun pražského času proti UTC v daném okamžiku (v minutách). */
function tzOffset(at: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
    .formatToParts(at).map((x) => [x.type, x.value]));
  const local = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return Math.round((local - Math.floor(at.getTime() / 60000) * 60000) / 60000);
}
/** Půlnoc daného pražského dne jako okamžik v UTC. */
function pragueMidnight(y: number, m: number, d: number) {
  const guess = new Date(Date.UTC(y, m, d));
  return new Date(guess.getTime() - tzOffset(guess) * 60000);
}

/** Začátek a konec aktuálního období (pražský čas). U "total" null. */
export function periodWindow(p: Period, now = new Date()): { from: Date | null; to: Date | null } {
  if (p === "total") return { from: null, to: null };
  const local = new Date(now.getTime() + tzOffset(now) * 60000);
  const y = local.getUTCFullYear(), m = local.getUTCMonth(), d = local.getUTCDate();
  if (p === "month") return { from: pragueMidnight(y, m, 1), to: pragueMidnight(y, m + 1, 1) };
  if (p === "day") return { from: pragueMidnight(y, m, d), to: pragueMidnight(y, m, d + 1) };
  const back = (local.getUTCDay() + 6) % 7; // týden od pondělí
  return { from: pragueMidnight(y, m, d - back), to: pragueMidnight(y, m, d - back + 7) };
}

/** Kolik Lojzíků má uživatel použito a kolik mu zbývá. */
export async function quota(db: SupabaseClient, user: { id: string; email?: string | null; is_anonymous?: boolean }): Promise<Quota> {
  // Zkouška bez registrace: jeden Lojzík celkem (lib/trial.ts), bez obnovy a bez výjimek
  if (user.is_anonymous) {
    const { count, error } = await db.from("ai_usage").select("id", { count: "exact", head: true }).eq("user_id", user.id);
    const used = error ? TRIAL_LIMIT : count || 0;
    return { unlimited: false, limit: TRIAL_LIMIT, used, left: Math.max(0, TRIAL_LIMIT - used), period: "total", resetAt: null, on: true, trial: true };
  }
  const p = period();
  const { from, to } = periodWindow(p);
  let resetAt = to ? to.toISOString() : null;
  const [paid, prof] = await Promise.all([paidPlan(db, user.id), db.from("ai_plans").select("*").eq("user_id", user.id).maybeSingle()]);
  // Tarif pro celou rodinu: Lojzíky počítáme za všechny dospělé s plným přístupem dohromady
  const pool = paid.plan?.family ? paid.pool : [user.id];
  let q = db.from("ai_usage").select("id", { count: "exact", head: true }).in("user_id", pool);
  if (from) q = q.gte("created_at", from.toISOString());
  const { count, error } = await q;
  const used = count || 0;
  // Tabulka ještě není (SQL nespuštěné): nic neomezujeme
  if (error) return { unlimited: true, limit: 0, used: 0, left: 0, period: p, resetAt, on: false };
  const plan = prof.error ? null : (prof.data as { ai_limit?: number | null; model?: string | null; bonus?: number | null } | null);
  const own = plan?.ai_limit;
  const tier = paid.plan ? (TIERS as Record<number, { limit: number }>)[paid.plan.tier] : null;
  // Vlastní limit od provozovatele (ai_plans) a tarif: platí to výhodnější
  let limit = typeof own === "number" && own >= 0 ? own : defaultLimit();
  if (tier && tier.limit >= 0) limit = Math.max(limit, tier.limit);
  if (isReviewer(user.email)) limit = Math.max(limit, REVIEW_LIMIT); // recenzent Google Play
  const special = unlimitedEmail(user.email) || (typeof own === "number" && own < 0); // ai_limit -1 = bez omezení
  let unlimited = special || (!!tier && tier.limit < 0);
  // Jednorázoví Lojzíci navíc (sloupec bonus z supabase/lojzici-navic.sql): přičtou se k měsíčním a nepropadají
  const bonus = Math.max(0, Number(plan?.bonus) || 0);
  const monthLeft = Math.max(0, limit - used);
  const out: Quota = { unlimited, limit, used, left: unlimited ? Infinity : monthLeft + bonus, bonus, monthLeft, period: p, resetAt, on: true, smart: plan?.model === "sonnet", plan: paid.plan };
  // Jedu bomby: 500 měsíčně a k tomu pojistka férového používání (nejvýš 20 za den pro celou rodinu)
  const perDay = paid.plan?.perDay;
  if (!special && perDay && out.left > 0) {
    const day = periodWindow("day");
    const d = await db.from("ai_usage").select("id", { count: "exact", head: true }).in("user_id", pool).gte("created_at", day.from!.toISOString());
    const dayLeft = Math.max(0, perDay - (d.count || 0));
    out.dayLeft = dayLeft;
    if (dayLeft <= 0) { unlimited = false; resetAt = day.to!.toISOString(); Object.assign(out, { unlimited, left: 0, monthLeft: 0, resetAt, dayCap: true }); }
  }
  return out;
}

/** Dospělí s plným přístupem ve stejné rodině (bez babiček a chův jen ke čtení). Bez rodiny jen sám účet. */
async function familyPool(db: SupabaseClient, userId: string) {
  const me = await db.from("family_members").select("family_id").eq("user_id", userId).maybeSingle();
  if (me.error || !me.data?.family_id) return [userId];
  const all = await db.from("family_members").select("user_id,role").eq("family_id", me.data.family_id);
  if (all.error) return [userId];
  const ids = (all.data || []).filter((m: { role?: string }) => (m.role || "full") === "full").map((m: { user_id: string }) => m.user_id);
  return ids.includes(userId) ? ids : [userId, ...ids];
}

/** Placený tarif účtu: jeho vlastní předplatné, nebo rodinný tarif někoho z rodiny. Platí ten vyšší. */
export async function paidPlan(db: SupabaseClient, userId: string): Promise<{ plan: Paid | null; pool: string[] }> {
  const pool = await familyPool(db, userId);
  const r = await db.from("purchases").select("token,user_id,product_id,state,expires_at,auto_renew").eq("kind", "sub").in("user_id", pool);
  if (r.error) return { plan: null, pool };
  let best: Paid | null = null;
  for (const p of r.data || []) {
    const t = tierOf(p.product_id);
    if (!t || !subActive(p)) continue;
    const own = p.user_id === userId;
    if (!own && !t.family) continue; // Pohodinda je jen pro účet, který platí
    if (best && (best.tier > t.id || (best.tier === t.id && (best.own || !own)))) continue;
    best = { tier: t.id, name: t.name, product: p.product_id, own, family: t.family, perDay: t.perDay, expiresAt: p.expires_at, autoRenew: p.auto_renew, state: p.state, yearly: t.yearly, ...(own ? { token: p.token } : {}) };
  }
  return { plan: best, pool };
}

/** Chytřejší model (Sonnet) pro placené tarify. */
export const smartModel = () => process.env.CLAUDE_MODEL || "claude-sonnet-5-5";
/** Levnější model (Haiku, asi 20× levnější) pro bezplatné Lojzíky. CLAUDE_FREE_MODEL ho přepíše (např. zpět na Sonnet). */
export const freeModel = () => process.env.CLAUDE_FREE_MODEL || "claude-haiku-5-5";

/** Má uživatel ještě aspoň jednoho Lojzíka? Když ne, vyhodí NoLojzikError. Vrací model, kterým se má číst. */
export async function needLojzik(db: SupabaseClient, user: { id: string; email?: string | null; is_anonymous?: boolean }): Promise<string> {
  const q = await quota(db, user);
  if (q.trial) { if (q.left <= 0) throw new NoLojzikError(); return freeModel(); }
  if (!unlimitedEmail(user.email) && !q.unlimited && q.left <= 0) throw new NoLojzikError();
  // Sonnet jen když je to u účtu v ai_plans výslovně (model = 'sonnet', budoucí placené tarify).
  // Vyšší limit sám model nemění (např. tester se 100 Lojzíky čte dál Haiku).
  return q.smart ? smartModel() : freeModel();
}

/** Spotřeba tokenů jednoho Lojzíka, po modelech (čtení může projít dvěma modely, dotaz i rozpoznáním). */
export type Meter = Record<string, { in: number; out: number }>;
export const newMeter = (): Meter => ({});
type Usage = { input_tokens?: number | null; output_tokens?: number | null; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null };
/** Připíše spotřebu jedné odpovědi Claude do měřáku. */
export function measure(m: Meter | undefined, model: string, usage?: Usage | null) {
  if (!m || !usage) return;
  const x = (m[model] ||= { in: 0, out: 0 });
  x.in += (usage.input_tokens || 0) + (usage.cache_read_input_tokens || 0) + (usage.cache_creation_input_tokens || 0);
  x.out += usage.output_tokens || 0;
}

/** Zapíše použití AI (jeden Lojzík). Vrací id záznamu, nebo null. */
export async function spendLojzik(db: SupabaseClient, userId: string, what: { kind: string; label: string; sourceId?: string | null; meter?: Meter; noBonus?: boolean }) {
  const row = { user_id: userId, kind: what.kind.slice(0, 20), label: what.kind === "dotaz" ? "Dotaz" : what.label.replace(/\s+/g, " ").trim().slice(0, 200), source_id: what.sourceId || null };
  const m = what.meter || {};
  const models = Object.keys(m);
  // Hlavní model = ten s nejvíc tokeny; tokeny po modelech kvůli ceně (sloupce z supabase/ai-tokeny.sql)
  const main = models.sort((a, b) => m[b].in + m[b].out - m[a].in - m[a].out)[0] || "";
  const full = models.length ? { ...row, model: main, input_tokens: models.reduce((s, k) => s + m[k].in, 0), output_tokens: models.reduce((s, k) => s + m[k].out, 0), tokens: m } : row;
  let r = await db.from("ai_usage").insert(full).select("id").single();
  // Sloupce pro tokeny ještě nejsou (SQL nespuštěné): uložit bez nich
  if (r.error && full !== row && (r.error.code === "42703" || r.error.code === "PGRST204")) r = await db.from("ai_usage").insert(row).select("id").single();
  if (r.error) { if (r.error.code !== "42P01") console.error("ai_usage insert failed", r.error.message); return null; }
  if (!what.noBonus) await useBonus(db, userId, r.data.id as string);
  return r.data.id as string;
}

// Čtení, které nic nenašlo, se smí dočíst bez dalšího Lojzíka, když člověk vybere, kam zpráva patří („Kam s tím?“).
// Podpis brání tomu, aby si aplikace takto vracela i jiná čtení.
const againSign = (userId: string, id: string) => createHmac("sha256", process.env.SCHOOL_SECRET || "").update("again:" + userId + ":" + id).digest("base64url");
export const againToken = (userId: string, id: string) => ((process.env.SCHOOL_SECRET || "").length >= 24 ? id + "." + againSign(userId, id) : "");

/** Vrátí Lojzíka za první čtení (jen jednou a do hodiny) a jeho spotřebu připíše do měřáku nového čtení. */
export async function freeAgain(db: SupabaseClient, userId: string, token: string, meter: Meter) {
  const [id, sign] = token.split(".");
  if (!againToken(userId, id) || !sign || !timingSafeEqual(createHash("sha256").update(sign).digest(), createHash("sha256").update(againSign(userId, id)).digest())) return false;
  const r = await db.from("ai_usage").delete().eq("id", id).eq("user_id", userId).gte("created_at", new Date(Date.now() - 3600000).toISOString()).select("*");
  if (r.error || !r.data?.length) return false;
  for (const [m, u] of Object.entries((r.data[0].tokens || {}) as Meter)) meter[m] = { in: Number(u.in) || 0, out: Number(u.out) || 0 };
  return true;
}

/** Když měsíční Lojzíci už došli, ubere jednoho jednorázového (bonus). Bez sloupce bonus nic nedělá. */
async function useBonus(db: SupabaseClient, userId: string, usageId: string) {
  const plan = await db.from("ai_plans").select("*").eq("user_id", userId).maybeSingle();
  const p = plan.error ? null : (plan.data as { ai_limit?: number | null; bonus?: number | null } | null);
  if (!p || !(Number(p.bonus) > 0) || (typeof p.ai_limit === "number" && p.ai_limit < 0)) return;
  // Stejný výpočet jako quota(): tarif (i rodinný) a společná zásoba rodiny
  const paid = await paidPlan(db, userId);
  const tier = paid.plan ? (TIERS as Record<number, { limit: number }>)[paid.plan.tier] : null;
  if (tier && tier.limit < 0) return; // tarif bez omezení: bonus se nebere
  let limit = typeof p.ai_limit === "number" && p.ai_limit >= 0 ? p.ai_limit : defaultLimit();
  if (tier) limit = Math.max(limit, tier.limit);
  const pool = paid.plan?.family ? paid.pool : [userId];
  const { from } = periodWindow(period());
  let q = db.from("ai_usage").select("id", { count: "exact", head: true }).in("user_id", pool).neq("id", usageId);
  if (from) q = q.gte("created_at", from.toISOString());
  const { count, error } = await q;
  if (error || (count || 0) < limit) return; // ještě se bralo z měsíčních
  const u = await db.rpc("use_lojzik_bonus", { uid: userId });
  if (u.error) console.error("use_lojzik_bonus failed", u.error.message);
}

/** Pro JSON: Infinity se nedá poslat. */
export const quotaJson = (q: Quota) => ({ ...q, left: q.unlimited ? null : q.left });
