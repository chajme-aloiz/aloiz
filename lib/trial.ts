// Zkouška bez registrace („ochutnávka“): kdo Aloize jen zkouší, dostane anonymní účet (Supabase anonymous sign-in).
// Smí si vyzkoušet přesně JEDNO přečtení přes AI (1 Lojzík), a to jen u rozumně velké zprávy.
// Ochrana proti obcházení (nový anonymní účet = nový pokus):
//   - každý anonymní účet nejvýš 1 čtení (tabulka trial_ai, unikátní user_id = i při souběžných požadavcích)
//   - nejvýš TRIAL_PER_IP čtení z jedné IP adresy za 24 hodin (ukládá se jen otisk IP, ne adresa)
//   - nejvýš TRIAL_PER_DAY čtení na zkoušku celkem za 24 hodin (pojistka nákladů)
//   - Cloudflare Turnstile (ochrana proti robotům), když je nastavený TURNSTILE_SECRET_KEY
//   - velikost: 1 fotka nebo 1 PDF, text do TRIAL_MAX_CHARS znaků, celkem do TRIAL_MAX_TOKENS tokenů
// Neregistrované účty se nejpozději do 24 hodin od založení samy smažou i s daty a soubory (cleanupTrials z /api/push/cron).
// Aplikace navíc sama hlídá uplynulý čas při každém otevření (trialExpired v lib/aloiz-app.js).
// Dokud není spuštěné supabase/zkouska.sql, čtení na zkoušku nejde (bez ochrany AI nepouštíme).
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { deleteAccount } from "@/lib/account";

const num = (v: string | undefined, d: number) => { const n = parseInt(v || "", 10); return Number.isFinite(n) && n >= 0 ? n : d; };
export const trialLimits = () => ({
  maxChars: num(process.env.TRIAL_MAX_CHARS, 4000),       // vložený text (asi 2 strany)
  maxNote: 500,                                            // poznámka k souboru
  maxTokens: num(process.env.TRIAL_MAX_TOKENS, 10000),     // celý vstup pro AI (zhruba 3 strany PDF nebo 1–2 fotky)
  maxPdfBytes: num(process.env.TRIAL_MAX_PDF_BYTES, 1_500_000), // velikost PDF
  images: 1, pdfs: 1,
  perIp: num(process.env.TRIAL_PER_IP, 3),
  perDay: num(process.env.TRIAL_PER_DAY, 200),
  // Za kolik hodin od založení se zkouška smaže. Víc než 24 nejde (slibujeme to v aplikaci).
  hours: Math.min(24, Math.max(1, num(process.env.TRIAL_HOURS, 24))),
});

export class TrialError extends Error {
  constructor(public code: "trial_big" | "trial_busy" | "trial_bot" | "trial_off" | "no_lojzik") { super(code); }
}

/** Otisk IP adresy (s tajnou solí): pozná stejnou adresu, ale adresu samotnou neukládáme. */
export function ipHash(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "";
  if (!ip) return "";
  const salt = process.env.TRIAL_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "aloiz";
  return createHash("sha256").update(salt + "|" + ip).digest("hex").slice(0, 32);
}
const clientIp = (req: Request) => (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "";

export const turnstileOn = () => !!process.env.TURNSTILE_SECRET_KEY;
/** Ověří token z Cloudflare Turnstile. Bez nastaveného klíče se neověřuje (zůstávají limity podle IP). */
export async function checkHuman(req: Request, token: unknown) {
  if (!turnstileOn()) return;
  if (typeof token !== "string" || !token || token.length > 4096) throw new TrialError("trial_bot");
  const form = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token });
  const ip = clientIp(req); if (ip) form.set("remoteip", ip);
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    const out = (await r.json()) as { success?: boolean };
    if (!out.success) throw new TrialError("trial_bot");
  } catch (e) {
    if (e instanceof TrialError) throw e;
    console.error("turnstile failed", e instanceof Error ? e.message : e);
    throw new TrialError("trial_bot");
  }
}

/** Zarezervuje jediné čtení na zkoušku. Vyhodí TrialError, když už bylo použité nebo je překročený limit. */
export async function reserveTrial(db: SupabaseClient, userId: string, ip: string) {
  const L = trialLimits();
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const [all, same] = await Promise.all([
    db.from("trial_ai").select("user_id", { count: "exact", head: true }).gte("created_at", since),
    ip ? db.from("trial_ai").select("user_id", { count: "exact", head: true }).eq("ip_hash", ip).gte("created_at", since) : Promise.resolve({ count: 0, error: null }),
  ]);
  if (all.error || same.error) { console.error("trial_ai", (all.error || same.error)?.message); throw new TrialError("trial_off"); }
  if ((all.count || 0) >= L.perDay || (same.count || 0) >= L.perIp) throw new TrialError("trial_busy");
  // Unikátní user_id: druhý (i souběžný) pokus téhož účtu neprojde
  const r = await db.from("trial_ai").insert({ user_id: userId, ip_hash: ip });
  if (r.error) {
    if (r.error.code === "23505") throw new TrialError("no_lojzik");
    console.error("trial_ai insert", r.error.message); throw new TrialError("trial_off");
  }
}
/** Čtení se nepovedlo (chyba AI, moc velké): pokus vrátit, ať to jde zkusit znovu. */
export async function releaseTrial(db: SupabaseClient, userId: string) {
  await db.from("trial_ai").delete().eq("user_id", userId);
}

/** Smaže neregistrované účty starší než TRIAL_HOURS (i s daty a fotkami) a staré otisky IP. Volá /api/push/cron každých 5 minut.
 *  Maže se už 15 minut před koncem lhůty, ať se to stihne i s rezervou na plánovač. */
export async function cleanupTrials(db: SupabaseClient, max = 25) {
  const { hours } = trialLimits();
  const minutes = Math.max(30, hours * 60 - 15);
  let r = await db.rpc("trial_stale_minutes", { minutes, max_rows: max });
  // Bez spuštěného supabase/zkouska-24h.sql: starší funkce po dnech (1 den = 24 hodin, plus nejvýš 5 minut plánovače)
  if (r.error && /trial_stale_minutes|schema cache|function/i.test(r.error.message)) r = await db.rpc("trial_stale", { days: 1, max_rows: max });
  if (r.error) { if (!/trial_stale|schema cache/i.test(r.error.message)) console.error("trial cleanup", r.error.message); return { deleted: 0 }; }
  let deleted = 0;
  for (const row of (r.data || []) as ({ id: string } | string)[]) {
    const id = typeof row === "string" ? row : row.id;
    if (id && (await deleteAccount(db, { id }))) deleted++;
  }
  // Otisky IP stačí na 24 hodin, necháme je den navíc
  await db.from("trial_ai").delete().lt("created_at", new Date(Date.now() - 48 * 3600 * 1000).toISOString());
  return { deleted };
}
