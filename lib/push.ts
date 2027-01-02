// Odesílání upozornění do telefonu a počítače (Web Push, zdarma, bez další služby).
import webpush from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";

let ready = false;
export function pushConfigured() {
  return !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}
function setup() {
  if (ready) return;
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const subject = process.env.VAPID_SUBJECT || (host ? "https://" + host : "mailto:support@aloiz.eu");
  webpush.setVapidDetails(subject, process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  ready = true;
}

/** Tlačítka v upozornění: Odložit (otevře aplikaci) a u úkolu Hotovo (odškrtne rovnou, ověří se podpisem token). */
export type PushActions = { snooze: string; done?: string; token?: string; fail?: string };
export type PushMessage = { title: string; body: string; tag?: string; url?: string; act?: PushActions };
type Sub = { endpoint: string; p256dh: string; auth: string };

/** Pošle zprávu na všechna zařízení rodiče. Neplatná zařízení smaže. Vrací počet doručených. */
export async function sendToUser(db: SupabaseClient, userId: string, msg: PushMessage, subs?: Sub[]) {
  return (await sendToUserDetailed(db, userId, msg, subs)).ok;
}

/** Výsledek pro jedno zařízení: ok = převzala ho služba prohlížeče, gone = odběr už neplatí (smazán), fail = jiná chyba. */
export type PushResult = { endpoint: string; status: "ok" | "gone" | "fail"; code?: number };

/** Jako sendToUser, ale vrátí i výsledek pro každé zařízení (pro zkušební upozornění). */
export async function sendToUserDetailed(db: SupabaseClient, userId: string, msg: PushMessage, subs?: Sub[]) {
  setup();
  const list = subs ?? ((await db.from("push_subs").select("endpoint,p256dh,auth").eq("user_id", userId)).data as Sub[] | null) ?? [];
  let ok = 0;
  const results: PushResult[] = [];
  const payload = JSON.stringify({ title: msg.title, body: msg.body, tag: msg.tag || "", url: msg.url || "/", ...(msg.act ? { act: msg.act } : {}) });
  await Promise.all(list.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 6 * 3600, urgency: "high" });
      ok++;
      results.push({ endpoint: s.endpoint, status: "ok" });
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) {
        await db.from("push_subs").delete().eq("endpoint", s.endpoint);
        results.push({ endpoint: s.endpoint, status: "gone", code });
      } else {
        console.error("push failed", code, e instanceof Error ? e.message : e);
        results.push({ endpoint: s.endpoint, status: "fail", code });
      }
    }
  }));
  return { ok, total: list.length, results };
}

/** Nedošlo to na žádné zařízení jen kvůli výpadku (síť, přetížená služba prohlížeče)? Pak má smysl to zkusit znovu. */
export const pushRetry = (r: { ok: number; results: PushResult[] }) =>
  !r.ok && r.results.some((x) => x.status === "fail" && (!x.code || x.code === 408 || x.code === 429 || x.code >= 500));
