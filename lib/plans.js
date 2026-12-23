// Placené tarify a jednorázové nákupy Lojzíků (Google Play). Sdílí je server (lib/lojzik.ts, lib/play.ts) i aplikace.
// ID produktů jsou v Play Console napevno (návod /mnt/project-files/aloiz/google-play/navod-predplatne.md).
// Každé předplatné má v Play Console JEN JEDEN základní plán: obal Android apky (TWA) neumí vybrat mezi víc plány
// jednoho produktu. Roční platba je proto samostatný produkt s koncovkou _rocne.

/** Tarify: limit Lojzíků za měsíc (-1 = bez omezení), family = sdílí ho celá rodina (dospělí s plným přístupem),
 *  statement = nejvíc pohybů a stran (PDF) v jednom výpisu z banky (Výdaje jsou od Zlaté klasiky; uživatel 23. 12.),
 *  perDay = pojistka férového používání (Lojzíků za den pro celou rodinu, platí i před vyčerpáním měsíčních). */
export const TIERS = {
  1: { name: "Pohodinda", limit: 25, family: false, price: 49, year: 490 },
  2: { name: "Zlatá klasika", limit: 50, family: true, statement: { moves: 500, pages: 60 }, price: 89, year: 890 },
  3: { name: "Jedu bomby", limit: 500, family: true, perDay: 20, statement: { moves: 1500, pages: 100 }, price: 199, year: 1990 },
};

/** Produkt předplatného → tarif a délka. */
export const SUBS = {
  aloiz_tarif_1: { tier: 1, yearly: false },
  aloiz_tarif_2: { tier: 2, yearly: false },
  aloiz_tarif_3: { tier: 3, yearly: false },
  aloiz_tarif_1_rocne: { tier: 1, yearly: true },
  aloiz_tarif_2_rocne: { tier: 2, yearly: true },
  aloiz_tarif_3_rocne: { tier: 3, yearly: true },
};

/** Jednorázové nákupy: produkt → počet Lojzíků navíc (nepropadají). */
export const ONCE = { lojzici_10: { lojzici: 10, price: 39 } };

export const PLAY_PACKAGE = "eu.aloiz.app";
export const PLAY_METHOD = "https://play.google.com/billing";

/** Tarif podle ID produktu, nebo null. */
export function tierOf(productId) {
  const s = SUBS[productId];
  return s ? { id: s.tier, yearly: s.yearly, ...TIERS[s.tier] } : null;
}

/** Odkaz na správu (zrušení) předplatného v Google Play. */
export function manageUrl(productId) {
  return "https://play.google.com/store/account/subscriptions?package=" + PLAY_PACKAGE + (productId ? "&sku=" + encodeURIComponent(productId) : "");
}
