// Nové záznamy, které přišly mimo aplikaci (e-mail, WhatsApp, škola):
// 1) otevřená aplikace se hned obnoví (Supabase Realtime Broadcast, bez změny databáze),
// 2) zavřená dostane upozornění do telefonu (dá se vypnout v Nastavení > Upozornění > Nové záznamy).
import { adminClient } from "@/lib/supabase-server";
import { pushConfigured, sendToUser } from "@/lib/push";
import { S, RC, normLang } from "@/lib/i18n-server";
import { subsSaved } from "@/lib/subs-server";

type Db = ReturnType<typeof adminClient>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Profile = Record<string, any> & { id: string };

/** Kanál, který poslouchá aplikace přihlášeného uživatele (stejný název v lib/aloiz-app.js). */
export const newsTopic = (userId: string) => "aloiz-news-" + userId;

/** Pošle signál „máš novinky“ otevřeným aplikacím. Obsah záznamů nenese, aplikace si je načte sama. */
export async function broadcastNews(userIds: string[], payload: { n: number; count?: number; approve?: boolean; needsCheck?: boolean; summary?: string; url?: string; share?: string; bg?: number; rc?: number; sb?: number; car?: number }) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || !userIds.length) return;
  try {
    const r = await fetch(url + "/realtime/v1/api/broadcast", {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ messages: userIds.map((id) => ({ topic: newsTopic(id), event: "news", payload })) }),
    });
    if (!r.ok) console.error("news broadcast failed", r.status);
  } catch (e) { console.error("news broadcast failed", e instanceof Error ? e.message : e); }
}

/** Kdo upozornění na nové záznamy vypnul (značka v údajích účtu, jako aloiz_push_hint). */
async function newsOff(db: Db, userId: string) {
  try {
    const { data } = await db.auth.admin.getUserById(userId);
    return data?.user?.user_metadata?.aloiz_news_off === true;
  } catch { return false; }
}

/** Ohlásí nově uložené (nebo ke schválení nalezené) záznamy: rodině do otevřené aplikace, odesílateli i do telefonu. */
export async function announceNew(db: Db, profile: Profile, opts: { n: number; count: number; label: string; approve: boolean; needsCheck: boolean; needsApproval: boolean; summary: string; url: string; familyId?: string; push: boolean;
  /** Kolik se uložilo do modulů (účtenky, předplatné, auto) */
  rc?: number; sb?: number; car?: number }) {
  const rc = opts.rc || 0, sb = opts.sb || 0, car = opts.car || 0;
  if (opts.n <= 0 && !rc && !sb && !car) return;
  let ids = [profile.id];
  if (opts.familyId) {
    const { data } = await db.from("family_members").select("user_id").eq("family_id", opts.familyId);
    ids = [...new Set([profile.id, ...((data || []) as { user_id: string }[]).map((m) => m.user_id).filter(Boolean)])];
  }
  await broadcastNews(ids, { n: opts.n, count: opts.count, approve: opts.approve, needsCheck: opts.needsCheck, summary: opts.summary, url: opts.url, ...(rc ? { rc } : {}), ...(sb ? { sb } : {}), ...(car ? { car } : {}) });
  if (!opts.push || !pushConfigured() || await newsOff(db, profile.id)) return;
  const L = S[normLang(profile.lang)];
  // Bez zdroje a předmětu zprávy: jen „Aloiz“ a věta, co se uložilo (opts.label se do upozornění nepíše)
  // Jen moduly (bez záznamů v kalendáři): věta podle modulu.
  const mod = opts.n > 0 ? null
    : rc ? { body: RC[normLang(profile.lang)].saved(rc) }
    : sb ? { body: subsSaved(sb) }
    : { body: car > 1 ? "Zapsal jsem " + car + (car < 5 ? " záznamy" : " záznamů") + " do auta" : "Zapsal jsem to do auta" };
  const body = mod ? mod.body : opts.approve ? L.newFound(opts.count) : L.newSaved(opts.count);
  await sendToUser(db, profile.id, {
    title: "Aloiz",
    body: opts.summary ? body + ": " + opts.summary : body,
    tag: "news", url: opts.url,
  }).catch(() => 0);
}
