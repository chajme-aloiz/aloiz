// Další adresy pro přeposílání e-mailů: platí, až je majitel schránky potvrdí odkazem z e-mailu.
// Čekající adresy drží tabulka sender_checks (supabase/soubeh-a-email.sql), ověřené profiles.sender_emails.
import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { dictText } from "@/lib/i18n-dict";
import { normLang } from "@/lib/i18n-server";
import { sendMail } from "@/lib/mail-send";

const DAY = 86400000;
/** Nejvýš tolik dalších adres (ověřených i čekajících) */
const MAX = 5;
/** Odkaz platí týden. Za den nejvýš 3 e-maily na jednu adresu a 10 od jednoho účtu, ať přes Aloiz nejde nikoho zahltit. */
const VALID = 7 * DAY, PER_ADDRESS = 3, PER_USER = 10, WAIT = 60000;
type Check = { user_id: string; email: string; token: string | null; sent_at: string | null; sent_n: number; off: boolean };
type Owner = { id: string; email: string | null; lang?: string | null; sender_emails?: string[] | null };
const at = (c: Check) => (c.sent_at ? Date.parse(c.sent_at) : 0);
const today = (c: Check) => (Date.now() - at(c) < DAY ? c.sent_n : 0);

async function checksOf(db: SupabaseClient, col: "user_id" | "email", v: string): Promise<Check[]> {
  const r = await db.from("sender_checks").select("*").eq(col, v).order("created_at");
  if (r.error) throw new Error("sender checks failed: " + r.error.message);
  return (r.data || []) as Check[];
}
export const waiting = async (db: SupabaseClient, userId: string) => (await checksOf(db, "user_id", userId)).filter((c) => !c.off).map((c) => c.email);

/** Pošle na adresu odkaz k potvrzení (poprvé i znovu). Vrací chybu, nebo "" */
export async function askSender(db: SupabaseClient, p: Owner, email: string): Promise<"" | "have" | "many" | "wait" | "send"> {
  const have = (p.sender_emails || []).map((e) => e.toLowerCase());
  if (email === String(p.email || "").toLowerCase() || have.includes(email)) return "have";
  const [mine, same] = await Promise.all([checksOf(db, "user_id", p.id), checksOf(db, "email", email)]);
  const old = mine.find((c) => c.email === email);
  if ((!old || old.off) && have.length + mine.filter((c) => !c.off).length >= MAX) return "many";
  if (old && Date.now() - at(old) < WAIT) return "wait";
  if (same.reduce((n, c) => n + today(c), 0) >= PER_ADDRESS || mine.reduce((n, c) => n + today(c), 0) >= PER_USER) return "wait";
  const token = randomBytes(24).toString("hex"), lang = normLang(p.lang);
  // Nejdřív zapsat, pak poslat: když e-mail neodejde, adresa zůstane čekat a jde poslat znovu
  const r = await db.from("sender_checks").upsert({ user_id: p.id, email, token, off: false, sent_at: new Date().toISOString(), sent_n: (old ? today(old) : 0) + 1 }, { onConflict: "user_id,email" });
  if (r.error) throw new Error("sender check save failed: " + r.error.message);
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://aloiz.vercel.app").replace(/\/$/, "");
  return await sendMail(email, dictText(lang, "sndr.subject"), dictText(lang, "sndr.mail", String(p.email || ""), site + "/adresa/" + token)) ? "" : "send";
}

/** Odebere adresu, ověřenou i čekající */
export async function dropSender(db: SupabaseClient, p: Owner, email: string) {
  const a = await db.from("sender_checks").update({ off: true, token: null }).eq("user_id", p.id).eq("email", email);
  const b = await db.from("profiles").update({ sender_emails: (p.sender_emails || []).filter((e) => e.toLowerCase() !== email) }).eq("id", p.id);
  if (a.error || b.error) throw new Error("sender drop failed: " + (a.error || b.error)!.message);
}

/** Žádost podle odkazu z e-mailu, nebo null, když už neplatí */
export async function senderByToken(db: SupabaseClient, token: string): Promise<{ email: string; owner: Owner } | null> {
  if (!/^[a-f0-9]{48}$/.test(token)) return null;
  const { data } = await db.from("sender_checks").select("*").eq("token", token).eq("off", false).maybeSingle();
  if (!data || Date.now() - at(data as Check) > VALID) return null;
  const { data: owner } = await db.from("profiles").select("id,email,lang,sender_emails").eq("id", data.user_id).maybeSingle();
  return owner ? { email: data.email as string, owner: owner as Owner } : null;
}
const like = (s: string) => s.replace(/[\\%_]/g, "\\$&");
/** Majitel schránky klepl na Potvrdit. "own" = adresa má v Aloizovi vlastní účet a zprávy z ní chodí tam. */
export async function confirmSender(db: SupabaseClient, token: string): Promise<"ok" | "own" | "gone"> {
  const c = await senderByToken(db, token);
  if (!c) return "gone";
  const own = await db.from("profiles").select("id").ilike("email", like(c.email)).neq("id", c.owner.id).limit(1);
  if (own.error) throw new Error("sender owner failed: " + own.error.message);
  if (!own.data.length) {
    // Platí poslední potvrzení: jedna schránka patří jen k jednomu účtu
    const others = await db.from("profiles").select("id,sender_emails").contains("sender_emails", [c.email]).neq("id", c.owner.id);
    for (const o of others.data || []) await db.from("profiles").update({ sender_emails: (o.sender_emails as string[]).filter((e) => e !== c.email) }).eq("id", o.id);
    const r = await db.from("profiles").update({ sender_emails: [...new Set([...(c.owner.sender_emails || []), c.email])] }).eq("id", c.owner.id);
    if (r.error) throw new Error("sender confirm failed: " + r.error.message);
  }
  await db.from("sender_checks").delete().eq("user_id", c.owner.id).eq("email", c.email);
  return own.data.length ? "own" : "ok";
}

/** Přišel e-mail z adresy, která na potvrzení teprve čeká: připomenout to (nejvýš jednou za den) */
export async function remindSender(db: SupabaseClient, email: string) {
  const c = (await checksOf(db, "email", email)).find((x) => !x.off);
  if (!c || Date.now() - at(c) < DAY) return;
  const { data: p } = await db.from("profiles").select("id,email,lang,sender_emails").eq("id", c.user_id).maybeSingle();
  if (p) await askSender(db, p as Owner, email);
}
