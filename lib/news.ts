// Nové záznamy, které přišly mimo aplikaci (e-mail, WhatsApp, škola):
// 1) otevřená aplikace se hned obnoví (Supabase Realtime Broadcast, bez změny databáze),
// 2) zavřená dostane upozornění do telefonu (dá se vypnout v Nastavení > Upozornění > Nové záznamy).
import { adminClient } from "@/lib/supabase-server";
import { pushConfigured, sendToUser } from "@/lib/push";
import { S, normLang } from "@/lib/i18n-server";

type Db = ReturnType<typeof adminClient>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Profile = Record<string, any> & { id: string };

/** Kanál, který poslouchá aplikace přihlášeného uživatele (stejný název v lib/aloiz-app.js). */
export const newsTopic = (userId: string) => "aloiz-news-" + userId;

/** Pošle signál „máš novinky“ otevřeným aplikacím. Obsah záznamů nenese, aplikace si je načte sama. */
export async function broadcastNews(userIds: string[], payload: { n: number; approve?: boolean; share?: string; bg?: number; rc?: number }) {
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
export async function announceNew(db: Db, profile: Profile, opts: { n: number; label: string; approve: boolean; familyId?: string; push: boolean }) {
  if (opts.n <= 0) return;
  let ids = [profile.id];
  if (opts.familyId) {
    const { data } = await db.from("family_members").select("user_id").eq("family_id", opts.familyId);
    ids = [...new Set([profile.id, ...((data || []) as { user_id: string }[]).map((m) => m.user_id).filter(Boolean)])];
  }
  await broadcastNews(ids, { n: opts.n, approve: opts.approve });
  if (!opts.push || !pushConfigured() || await newsOff(db, profile.id)) return;
  const L = S[normLang(profile.lang)];
  const label = opts.label.replace(/\s+/g, " ").trim();
  await sendToUser(db, profile.id, {
    title: "Aloiz" + (label ? " · " + (label.length > 70 ? label.slice(0, 69) + "…" : label) : ""),
    body: opts.approve ? L.newFound(opts.n) : L.newSaved(opts.n),
    tag: "news", url: opts.approve ? "/" : "/?kontrola=1",
  }).catch(() => 0);
}
