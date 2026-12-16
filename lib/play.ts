// Ověřování nákupů z Google Play na serveru (Google Play Developer API) a přidělení tarifu nebo Lojzíků navíc.
// Aplikace koupí přes Digital Goods API (lib/billing.js) a pošle purchaseToken na /api/plan; tady se u Googlu ověří,
// že nákup je pravý, patří tomuto účtu a je zaplacený. Teprve pak se zapíše do tabulky purchases (supabase/predplatne.sql).
//
// Nastavení (Vercel, Secret): GOOGLE_PLAY_SERVICE_ACCOUNT = celý JSON klíč servisního účtu Google Cloud,
// který má v Play Console přístup k aplikaci (Zobrazit finanční údaje + Spravovat objednávky a předplatná).
// Bez něj se nákupy v aplikaci vůbec neukážou.
import { createHash, createSign } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ONCE, PLAY_PACKAGE, SUBS } from "@/lib/plans.js";

const API = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/";
const pkg = () => process.env.GOOGLE_PLAY_PACKAGE || PLAY_PACKAGE;

type Account = { client_email: string; private_key: string };
function account(): Account | null {
  const raw = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT;
  if (!raw) return null;
  try {
    const a = JSON.parse(raw) as Account;
    return a.client_email && a.private_key ? a : null;
  } catch { return null; }
}
/** Je placení nastavené (klíč servisního účtu ve Vercelu)? */
export const playConfigured = () => !!account();

/** Kód účtu, který aplikace předá Googlu při nákupu (obfuscatedAccountId). Google ho vrátí u nákupu,
 *  takže cizí purchaseToken nejde přivlastnit jinému účtu. Ze serveru i z aplikace vychází stejně. */
export const accountTag = (userId: string) => createHash("sha256").update("aloiz:" + userId).digest("hex").slice(0, 64);

let cached: { token: string; until: number } | null = null;
async function accessToken() {
  if (cached && cached.until > Date.now() + 60_000) return cached.token;
  const a = account();
  if (!a) throw new PlayError("billing_off");
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const body = b64({ alg: "RS256", typ: "JWT" }) + "." + b64({
    iss: a.client_email, scope: "https://www.googleapis.com/auth/androidpublisher",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  });
  const sig = createSign("RSA-SHA256").update(body).sign(a.private_key, "base64url");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: body + "." + sig }),
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok || !out.access_token) throw new PlayError("google_auth", out.error_description || out.error || String(r.status));
  cached = { token: out.access_token, until: Date.now() + (out.expires_in || 3600) * 1000 };
  return cached.token;
}

export class PlayError extends Error {
  constructor(public code: string, detail?: string) { super(detail ? code + ": " + detail : code); }
}

async function call(path: string, method = "GET") {
  const r = await fetch(API + encodeURIComponent(pkg()) + path, {
    method, headers: { authorization: "Bearer " + await accessToken(), ...(method === "POST" ? { "content-type": "application/json" } : {}) },
    body: method === "POST" ? "{}" : undefined,
  });
  const text = await r.text();
  const out = text ? JSON.parse(text) : {};
  if (!r.ok) throw new PlayError(r.status === 404 || r.status === 400 ? "not_found" : "google", out?.error?.message || String(r.status));
  return out;
}

type SubV2 = {
  subscriptionState?: string; latestOrderId?: string; linkedPurchaseToken?: string; testPurchase?: object;
  acknowledgementState?: string;
  externalAccountIdentifiers?: { obfuscatedExternalAccountId?: string };
  lineItems?: { productId: string; expiryTime?: string; autoRenewingPlan?: { autoRenewEnabled?: boolean }; offerDetails?: { basePlanId?: string; offerId?: string } }[];
};

/** Stav předplatného u Googlu, převedený na řádek tabulky purchases. */
async function fetchSub(token: string) {
  const s = (await call("/purchases/subscriptionsv2/tokens/" + encodeURIComponent(token))) as SubV2;
  const item = (s.lineItems || []).find((l) => l.productId in SUBS) || s.lineItems?.[0];
  return {
    raw: s,
    row: {
      product_id: item?.productId || "",
      kind: "sub",
      state: (s.subscriptionState || "").replace(/^SUBSCRIPTION_STATE_/, ""),
      expires_at: item?.expiryTime || null,
      auto_renew: item?.autoRenewingPlan?.autoRenewEnabled ?? null,
      offer: [item?.offerDetails?.basePlanId, item?.offerDetails?.offerId].filter(Boolean).join("/") || null,
      order_id: s.latestOrderId || null,
      linked_token: s.linkedPurchaseToken || null,
      test: !!s.testPurchase,
    },
    tag: s.externalAccountIdentifiers?.obfuscatedExternalAccountId || null,
    needsAck: s.acknowledgementState === "ACKNOWLEDGEMENT_STATE_PENDING",
  };
}

/** Předplatné, které ještě platí (i zrušené do konce zaplaceného období, i v době odkladu po neprošlé platbě). */
export function subActive(p: { state?: string | null; expires_at?: string | null }, now = Date.now()) {
  const exp = p.expires_at ? Date.parse(p.expires_at) : 0;
  if (p.state === "ACTIVE" || p.state === "IN_GRACE_PERIOD") return exp > now - 3 * 86400_000; // rezerva, než ho noční kontrola obnoví
  if (p.state === "CANCELED") return exp > now;
  return false;
}

export type VerifyResult = { ok: true; kind: "sub" | "once"; pending?: boolean; added?: number } | { ok: false; error: string; renewing?: boolean };

/** Ověří nákup u Googlu a přidělí ho účtu. Bezpečné zavolat víckrát se stejným tokenem. */
export async function verifyPurchase(db: SupabaseClient, userId: string, sku: string, token: string): Promise<VerifyResult> {
  if (!token || token.length > 4000) return { ok: false, error: "bad_token" };
  const tag = accountTag(userId);
  // Komu nákup patří: jinému účtu ho nepřepíšeme
  const prev = await db.from("purchases").select("user_id, auto_renew").eq("token", token).maybeSingle();
  if (prev.error && prev.error.code === "42P01") return { ok: false, error: "no_table" };
  // renewing: předplatné jiného účtu se dál obnovuje → Google Play v tomhle telefonu nový nákup nedovolí
  if (prev.data?.user_id && prev.data.user_id !== userId) {
    let renewing = false;
    if (sku in SUBS) { try { renewing = (await fetchSub(token)).row.auto_renew !== false; } catch { renewing = prev.data.auto_renew !== false; } }
    return { ok: false, error: "other_account", renewing };
  }

  if (sku in SUBS) {
    const s = await fetchSub(token);
    if (s.tag && s.tag !== tag) return { ok: false, error: "other_account", renewing: s.row.auto_renew !== false };
    if (!(s.row.product_id in SUBS)) return { ok: false, error: "unknown_product" };
    const row = { token, user_id: userId, ...s.row, raw: s.raw, updated_at: new Date().toISOString() };
    const up = await db.from("purchases").upsert(row);
    if (up.error) return { ok: false, error: up.error.code === "42P01" ? "no_table" : "db" };
    // Změna tarifu: starý nákup už neplatí
    if (s.row.linked_token) await db.from("purchases").update({ state: "REPLACED", updated_at: row.updated_at }).eq("token", s.row.linked_token).eq("user_id", userId);
    if (s.row.state === "PENDING") return { ok: true, kind: "sub", pending: true };
    // Potvrdit Googlu do 3 dní, jinak nákup sám vrátí peníze
    if (s.needsAck && subActive(s.row)) await call("/purchases/subscriptions/" + encodeURIComponent(s.row.product_id) + "/tokens/" + encodeURIComponent(token) + ":acknowledge", "POST");
    return { ok: true, kind: "sub" };
  }

  const once = (ONCE as Record<string, { lojzici: number }>)[sku];
  if (!once) return { ok: false, error: "unknown_product" };
  const p = await call("/purchases/products/" + encodeURIComponent(sku) + "/tokens/" + encodeURIComponent(token)) as
    { purchaseState?: number; consumptionState?: number; orderId?: string; obfuscatedExternalAccountId?: string; purchaseType?: number; quantity?: number };
  if (p.obfuscatedExternalAccountId && p.obfuscatedExternalAccountId !== tag) return { ok: false, error: "other_account" };
  if (p.purchaseState === 2) return { ok: true, kind: "once", pending: true };
  if (p.purchaseState !== 0) return { ok: false, error: "not_paid" };
  // Víc balíčků najednou (Množství v Play Console): 2× = 20 Lojzíků
  const n = once.lojzici * Math.max(1, Math.min(20, Number(p.quantity) || 1));
  const g = await db.rpc("grant_lojzici_once", { tok: token, uid: userId, pid: sku, n, oid: p.orderId || null, is_test: p.purchaseType === 0, info: p });
  if (g.error) return { ok: false, error: g.error.code === "42883" || g.error.code === "PGRST202" ? "no_table" : "db" };
  // Spotřebovat, aby šel nákup koupit znovu (spotřebovaný nákup Google zároveň bere jako potvrzený)
  if (p.consumptionState !== 1) await call("/purchases/products/" + encodeURIComponent(sku) + "/tokens/" + encodeURIComponent(token) + ":consume", "POST")
    .catch((e) => console.error("play consume failed", e));
  return { ok: true, kind: "once", added: g.data ? n : 0 };
}

/** Jednou denně: zeptat se Googlu na stav všech předplatných, která ještě můžou platit (obnovení, zrušení, vrácení peněz). */
export async function refreshSubscriptions(db: SupabaseClient) {
  if (!playConfigured()) return { checked: 0 };
  const since = new Date(Date.now() - 40 * 86400_000).toISOString();
  const { data, error } = await db.from("purchases").select("token,state,expires_at").eq("kind", "sub")
    .in("state", ["ACTIVE", "IN_GRACE_PERIOD", "CANCELED", "ON_HOLD", "PAUSED", "PENDING"]).gte("updated_at", since).limit(500);
  if (error) return { checked: 0, error: error.message };
  let checked = 0, changed = 0;
  for (const p of data || []) {
    try {
      const s = await fetchSub(p.token);
      checked++;
      if (s.row.state !== p.state || s.row.expires_at !== p.expires_at) changed++;
      await db.from("purchases").update({ ...s.row, raw: s.raw, updated_at: new Date().toISOString() }).eq("token", p.token);
    } catch (e) {
      if (e instanceof PlayError && e.code === "not_found") await db.from("purchases").update({ state: "EXPIRED", updated_at: new Date().toISOString() }).eq("token", p.token);
      else console.error("play refresh failed", e);
    }
  }
  return { checked, changed };
}
