// Lojzíci: kolikrát smí uživatel použít AI (placeného Clauda). Jeden Lojzík = jedno přečtení
// (fotka, dokument, text, hlasovka, e-mail, WhatsApp) nebo jedna odpověď na dotaz. Stažení z Bakalářů nebo EduPage
// stojí nejvýš jednoho Lojzíka, a to jen když v něm AI něco najde.
//
// Nastavení na jednom místě:
//   AI_LIMIT          kolik Lojzíků za období (výchozí 4, uživatel 9. 12.)
//   AI_LIMIT_PERIOD   "month" (výchozí), "week", "day" nebo "total" (celkem, bez obnovy)
//   UNLIMITED_EMAILS  účty bez omezení (čárkami); bez omezení jsou i ADMIN_EMAILS
//   tabulka ai_plans  vlastní limit jednoho účtu (pro budoucí placené tarify), jinak AI_LIMIT; -1 = bez omezení
//                     bonus = jednorázoví Lojzíci navíc (dárek, dokoupení), nepropadají, berou se až po měsíčních
// Dokud není spuštěné supabase/lojzici.sql, nic se nepočítá ani neomezuje.
import type { SupabaseClient } from "@supabase/supabase-js";

export type Period = "month" | "week" | "day" | "total";
export type Quota = { unlimited: boolean; limit: number; used: number; left: number; bonus?: number; monthLeft?: number; period: Period; resetAt: string | null; on: boolean; smart?: boolean; trial?: boolean };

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
  const resetAt = to ? to.toISOString() : null;
  let q = db.from("ai_usage").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if (from) q = q.gte("created_at", from.toISOString());
  const [{ count, error }, prof] = await Promise.all([q, db.from("ai_plans").select("*").eq("user_id", user.id).maybeSingle()]);
  const used = count || 0;
  // Tabulka ještě není (SQL nespuštěné): nic neomezujeme
  if (error) return { unlimited: true, limit: 0, used: 0, left: 0, period: p, resetAt, on: false };
  const plan = prof.error ? null : (prof.data as { ai_limit?: number | null; model?: string | null; bonus?: number | null } | null);
  const own = plan?.ai_limit;
  const limit = typeof own === "number" && own >= 0 ? own : defaultLimit();
  const unlimited = unlimitedEmail(user.email) || (typeof own === "number" && own < 0); // ai_limit -1 = bez omezení
  // Jednorázoví Lojzíci navíc (sloupec bonus z supabase/lojzici-navic.sql): přičtou se k měsíčním a nepropadají
  const bonus = Math.max(0, Number(plan?.bonus) || 0);
  const monthLeft = Math.max(0, limit - used);
  return { unlimited, limit, used, left: unlimited ? Infinity : monthLeft + bonus, bonus, monthLeft, period: p, resetAt, on: true, smart: plan?.model === "sonnet" };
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
export async function spendLojzik(db: SupabaseClient, userId: string, what: { kind: string; label: string; sourceId?: string | null; meter?: Meter }) {
  const row = { user_id: userId, kind: what.kind.slice(0, 20), label: what.label.replace(/\s+/g, " ").trim().slice(0, 200), source_id: what.sourceId || null };
  const m = what.meter || {};
  const models = Object.keys(m);
  // Hlavní model = ten s nejvíc tokeny; tokeny po modelech kvůli ceně (sloupce z supabase/ai-tokeny.sql)
  const main = models.sort((a, b) => m[b].in + m[b].out - m[a].in - m[a].out)[0] || "";
  const full = models.length ? { ...row, model: main, input_tokens: models.reduce((s, k) => s + m[k].in, 0), output_tokens: models.reduce((s, k) => s + m[k].out, 0), tokens: m } : row;
  let r = await db.from("ai_usage").insert(full).select("id").single();
  // Sloupce pro tokeny ještě nejsou (SQL nespuštěné): uložit bez nich
  if (r.error && full !== row && (r.error.code === "42703" || r.error.code === "PGRST204")) r = await db.from("ai_usage").insert(row).select("id").single();
  if (r.error) { if (r.error.code !== "42P01") console.error("ai_usage insert failed", r.error.message); return null; }
  await useBonus(db, userId, r.data.id as string);
  return r.data.id as string;
}

/** Když měsíční Lojzíci už došli, ubere jednoho jednorázového (bonus). Bez sloupce bonus nic nedělá. */
async function useBonus(db: SupabaseClient, userId: string, usageId: string) {
  const plan = await db.from("ai_plans").select("*").eq("user_id", userId).maybeSingle();
  const p = plan.error ? null : (plan.data as { ai_limit?: number | null; bonus?: number | null } | null);
  if (!p || !(Number(p.bonus) > 0) || (typeof p.ai_limit === "number" && p.ai_limit < 0)) return;
  const limit = typeof p.ai_limit === "number" && p.ai_limit >= 0 ? p.ai_limit : defaultLimit();
  const { from } = periodWindow(period());
  let q = db.from("ai_usage").select("id", { count: "exact", head: true }).eq("user_id", userId).neq("id", usageId);
  if (from) q = q.gte("created_at", from.toISOString());
  const { count, error } = await q;
  if (error || (count || 0) < limit) return; // ještě se bralo z měsíčních
  const u = await db.rpc("use_lojzik_bonus", { uid: userId });
  if (u.error) console.error("use_lojzik_bonus failed", u.error.message);
}

/** Pro JSON: Infinity se nedá poslat. */
export const quotaJson = (q: Quota) => ({ ...q, left: q.unlimited ? null : q.left });
