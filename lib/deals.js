// Akční ceny u věcí v Nákupu (zkouška jen pro správce, 28. 12.): obchody, porovnání a hledání akce k napsané věci.
// Akce čte z letáku AI (app/api/deals), ke každé dá obecné názvy, jak je lidé píšou do nákupního seznamu („what“).
export const SHOPS = [
  {id: "lidl", name: "Lidl"}, {id: "kaufland", name: "Kaufland"}, {id: "penny", name: "Penny"}, {id: "albert", name: "Albert"},
  {id: "billa", name: "Billa"}, {id: "globus", name: "Globus"}, {id: "tesco", name: "Tesco"},
];
export const shopLabel = id => SHOPS.find(s => s.id === id)?.name || id;

const plain = s => String(s || "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
// Hrubý kořen slova, ať „rohlíky“ najdou „rohlík“ a „mléka“ „mléko“
const stem = w => { const s = w.replace(/(ami|emi|ach|ech|ich|ou|um|em|ym)$/, "").replace(/[aeiouy]+$/, ""); return s.length > 1 ? s : w; };
const words = s => (plain(s).match(/[a-z]+/g) || []).filter(w => w.length > 1).map(stem);

/** Kolik slov z napsané věci akce trefila (0 = nepatří k ní). Všechna slova obecného názvu musí být v napsané věci. */
export function dealScore(name, deal){
  const have = new Set(words(name));
  let best = 0;
  for (const w of deal.what || []){
    const need = words(w);
    if (need.length && need.every(x => have.has(x))) best = Math.max(best, need.length);
  }
  return best;
}
/** Cena za kilo, litr nebo kus. */
export const unitPrice = d => Number(d.amount) > 0 && d.unit ? d.price / d.amount * (d.unit === "ks" ? 1 : 1000) : null;

const cheaper = (a, b) => {
  const x = unitPrice(a), y = unitPrice(b);
  return a.unit === b.unit && x != null && y != null ? x - y || a.price - b.price : a.price - b.price;
};
/**
 * Všechny akce k věci ve vybraných obchodech, i víc značek z jednoho: nejdřív ty, co platí dnes (od nejlevnější), pak nadcházející.
 * @returns akce doplněné o soon = platí až později
 */
export function dealsFor(name, deals, shops, today){
  const hit = deals.filter(d => shops.includes(d.shop) && d.valid_to >= today)
    .map(d => ({...d, soon: d.valid_from > today, n: dealScore(name, d)})).filter(d => d.n);
  if (!hit.length) return [];
  // „arašídové máslo“ nesmí ukázat obyčejné máslo, když existuje přesnější shoda
  const top = Math.max(...hit.map(d => d.n));
  const sorted = hit.filter(d => d.n === top).sort((a, b) => a.soon - b.soon || cheaper(a, b));
  const seen = new Set();
  // Stejný výrobek ze dvou letáků jen jednou
  return sorted.filter(d => { const k = [d.shop, plain(d.name), plain(d.pack)].join("|"); return !seen.has(k) && seen.add(k); });
}
/** Akce z dealsFor po obchodech, první je obchod s nejlevnější akcí; [{shop, deals}] */
export function perShop(list){
  const m = new Map();
  for (const d of list) m.set(d.shop, [...(m.get(d.shop) || []), d]);
  return [...m].map(([shop, deals]) => ({shop, deals}));
}
/** Rozdělí věci podle obchodů; věc je pod každým, kde je dnes v akci, i když je jinde levnější (uživatel 28. 12.). [{shop, items}], shop "" = bez akce, vždy poslední. */
export function byShop(names, deals, shops, today){
  const m = new Map();
  for (const n of names){
    const at = new Set(dealsFor(n, deals, shops, today).filter(x => !x.soon).map(x => x.shop));
    for (const k of at.size ? at : [""]) m.set(k, [...(m.get(k) || []), n]);
  }
  return [...SHOPS.map(s => s.id), ""].filter(k => m.has(k)).map(k => ({shop: k, items: m.get(k)}));
}
