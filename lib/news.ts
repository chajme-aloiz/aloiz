// Nové záznamy, které přišly mimo aplikaci (e-mail, WhatsApp, škola):
// otevřená aplikace se hned obnoví (Supabase Realtime Broadcast, bez změny databáze).
import { adminClient } from "@/lib/supabase-server";

type Db = ReturnType<typeof adminClient>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Profile = Record<string, any> & { id: string };

/** Kanál, který poslouchá aplikace přihlášeného uživatele (stejný název v lib/aloiz-app.js). */
export const newsTopic = (userId: string) => "aloiz-news-" + userId;

/** Pošle signál „máš novinky“ otevřeným aplikacím. Obsah záznamů nenese, aplikace si je načte sama. */
export async function broadcastNews(userIds: string[], payload: { n: number; url?: string; share?: string; bg?: number; rc?: number; sb?: number; car?: number; duplicate?: boolean;
  /** Číslo uložené zprávy, kterou člověk sám vložil v Přidat */
  src?: string;
  /** Zápisy do Kroniky, pohyby do Výdajů a proč se tam něco nezapsalo (klíče textů aplikace) */
  kr?: number; ex?: number; blocked?: string[];
  /** Písemky zapsané do Rozvrhu a ty, u kterých se aplikace zeptá, čí jsou (id = úkol, jako který se zatím uložily) */
  wk?: number; wkAsk?: { id: string; kid: string; k: string; d: string; s: string; x: string }[];
  /** Zápisy do Návyků */
  hb?: number;
  /** Kam se co zapsalo (modul, počet, záznam, když je jeden) a na co se aplikace doptá */
  into?: { m: string; n: number; id?: string; url?: string }[]; asks?: { id: string; m: string; kind?: string; name?: string; from?: string; to?: string }[];
  /** V poslané fotce je školní rozvrh: aplikace ho pošle modulu Rozvrh */
  rz?: number;
  /** Rozvrh z fotky dočtený na pozadí */
  tt?: number;
  /** Výpis z banky dočtený na pozadí: jen počty */
  st?: { added: number; known: number; ask: number; sorted?: number; noAi: boolean } | { fail: true } }) {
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

/** Ohlásí nově uložené záznamy otevřeným aplikacím rodiny, aby si znovu načetly data. */
export async function announceNew(db: Db, profile: Profile, opts: { n: number; familyId?: string;
  /** Kolik se uložilo do modulů (účtenky, předplatné, auto) */
  rc?: number; sb?: number; car?: number;
  /** Jen znovu načíst data, nic neohlašovat */
  quiet?: boolean }) {
  const rc = opts.rc || 0, sb = opts.sb || 0, car = opts.car || 0;
  if (!opts.quiet && opts.n <= 0 && !rc && !sb && !car) return;
  let ids = [profile.id];
  if (opts.familyId) {
    const { data } = await db.from("family_members").select("user_id").eq("family_id", opts.familyId);
    ids = [...new Set([profile.id, ...((data || []) as { user_id: string }[]).map((m) => m.user_id).filter(Boolean)])];
  }
  await broadcastNews(ids, { n: opts.n, ...(rc ? { rc } : {}), ...(sb ? { sb } : {}), ...(car ? { car } : {}) });
}
