// Nákupy v Android apce z Google Play (Trusted Web Activity): Digital Goods API + Payment Request API.
// Funguje jen v apce z Google Play (android/, Play Billing zapnutý). Na webu a na iPhonu getDigitalGoodsService není
// a aplikace nákup neukáže. Nákup vždy ověří server (/api/plan, lib/play.ts), teprve pak se tarif přidělí.
import { PLAY_METHOD, SUBS, ONCE } from "./plans.js";

let svc = null, tried = false;
/** Služba Google Play, nebo null (web, iPhone, starší apka bez placení). */
export async function playService(){
  if (tried) return svc;
  tried = true;
  if (typeof window === "undefined" || !("getDigitalGoodsService" in window)) return null;
  try{ svc = await window.getDigitalGoodsService(PLAY_METHOD); }catch(e){ console.warn("play billing", e); svc = null; }
  return svc;
}

/** Ceny a názvy produktů z Google Play (jen ty, které v Play Console opravdu existují). productId → detail. */
export async function playDetails(){
  const s = await playService();
  if (!s) return null;
  try{
    const list = await s.getDetails([...Object.keys(SUBS), ...Object.keys(ONCE)]);
    return Object.fromEntries((list || []).map(d => [d.itemId, d]));
  }catch(e){ console.warn("play details", e); return {}; }
}

/** Cena hezky podle Google Play (s měnou zákazníka). */
export function priceText(d, locale){
  const p = d?.introductoryPrice || d?.price;
  if (!p) return "";
  try{ return new Intl.NumberFormat(locale, { style: "currency", currency: p.currency, maximumFractionDigits: Number(p.value) % 1 ? 2 : 0 }).format(Number(p.value)); }
  catch{ return p.value + " " + p.currency; }
}

/** Koupit produkt. Vrací PaymentResponse (details.purchaseToken), nebo vyhodí chybu (zrušeno zákazníkem = AbortError).
 *  Při změně tarifu old = { sku, token } dosavadního předplatného. */
export async function playBuy(sku, tag, old){
  const data = { sku, ...(tag ? { obfuscatedAccountId: tag } : {}) };
  if (old?.token){ data.oldSku = old.sku; data.purchaseToken = old.token; data.replacementMode = "withTimeProration"; }
  const req = new PaymentRequest([{ supportedMethods: PLAY_METHOD, data }],
    { total: { label: "Total", amount: { currency: "CZK", value: "0" } } });
  return req.show();
}

/** Nákupy, které Google Play u tohoto telefonu zná (aktivní předplatná a nespotřebované jednorázové nákupy). */
export async function playOwned(){
  const s = await playService();
  if (!s) return [];
  try{ return await s.listPurchases(); }catch{ return []; }
}
