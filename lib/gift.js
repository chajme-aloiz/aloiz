// Připomínka dárku k narozeninám a výročím: čisté výpočty dat, používá je aplikace i upozornění.
// Úkol má termín den před oslavou, opakuje se každý rok a v seznamech se objeví až `lead` dní před ní.
import { daysBetween } from "./span.js";

export const GIFT_LEADS = [7, 10, 14, 21, 30];
export const GIFT_DEF = 14;
export const isGift = it => it?.type !== "udalost" && it?.kind === "gift";
const pad = n => String(n).padStart(2, "0");

/** Den před oslavou jako „MM-DD“. 29. 2. i 1. 3. mají 28. 2., ať datum platí v každém roce. */
export function giftDay(m, d){
  const x = new Date(Date.UTC(2026, m - 1, m === 2 && d === 29 ? 28 : d - 1));
  return pad(x.getUTCMonth() + 1) + "-" + pad(x.getUTCDate());
}
/** Nejbližší termín koupě ode dneška včetně */
export function giftDate(m, d, today){
  const md = giftDay(m, d), y = Number(today.slice(0, 4)), first = y + "-" + md;
  return first >= today ? first : (y + 1) + "-" + md;
}
/** Upozornění v 9:00, `lead` dní a znovu 3 dny před oslavou (minuty před půlnocí dne termínu) */
export const giftRemind = lead => [...new Set([lead, 3])].map(n => (n - 1) * 1440 - 540).join(",");
/** Má už být úkol s termínem `date` vidět? */
export const giftShown = (date, lead, today) => daysBetween(today, date) <= (Number(lead) || GIFT_DEF) - 1;
