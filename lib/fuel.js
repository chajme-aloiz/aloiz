// Tankování a spotřeba v Autě (číslo 1 z porovnání apek, uživatel 2. 1. 2027). Tankování je záznam servisní knihy
// druhu „tank“ (tabulka car_log): price = cena celkem, km = tachometr, info = {liters: množství, unit: "l" | "kWh", full: false = ne do plna}.
// Bez textů, ty má aplikace (lib/aloiz-app.js) a dotazy (lib/ask.ts).

const num = (x) => { const n = Number(x); return Number.isFinite(n) && n > 0 ? n : 0; };
export const fuelUnit = (l) => (l?.info?.unit === "kWh" ? "kWh" : "l");

/**
 * Spotřeba auta. Počítá se mezi dvěma tankováními do plna se stavem km, neúplná mezi nimi se přičtou.
 * Když u tankování chybí km, vezme se tachometr zapsaný týž den. Elektřina a palivo se počítají zvlášť (plug-in hybrid).
 * Vrací {fills: [{log, unit, qty, km, full, per, price}] od nejstaršího, units: {l: {avg, last, perKm, price, currency, points}, kWh: …}}.
 * @param {any[]} logs @param {string} carId
 */
export function fuelStats(logs, carId) {
  const mine = logs.filter((l) => l.car_id === carId && l.day);
  const kmOn = new Map();
  for (const l of mine) if (l.kind === "km" && num(l.km)) kmOn.set(l.day, Math.max(kmOn.get(l.day) || 0, num(l.km)));
  const fills = mine.filter((l) => l.kind === "tank").map((l) => {
    const qty = num(l.info?.liters), cost = num(l.price);
    return { log: l, unit: fuelUnit(l), qty, km: num(l.km) || kmOn.get(l.day) || 0, full: l.info?.full !== false, per: 0, price: qty && cost ? cost / qty : 0 };
  }).sort((a, b) => a.log.day.localeCompare(b.log.day) || a.km - b.km || String(a.log.created_at || "").localeCompare(String(b.log.created_at || "")));
  const units = {};
  for (const unit of ["l", "kWh"]) {
    const list = fills.filter((f) => f.unit === unit);
    if (!list.length) continue;
    const priced = list.filter((f) => f.price), currency = priced.at(-1)?.log.currency || "CZK";
    let from = 0, qty = 0, cost = 0, whole = true, paid = true;
    let dist = 0, used = 0, paidKm = 0, spent = 0;
    const points = [];
    for (const f of list) {
      if (from) {
        qty += f.qty; cost += num(f.log.price);
        if (!f.qty) whole = false;
        if (!num(f.log.price) || (f.log.currency || "CZK") !== currency) paid = false;
      }
      if (!f.full || !f.km) continue;
      const km = f.km - from;
      if (from && km > 0) {
        if (whole) { f.per = (qty / km) * 100; dist += km; used += qty; points.push({ day: f.log.day, per: f.per }); }
        if (paid) { paidKm += km; spent += cost; }
      }
      from = f.km; qty = 0; cost = 0; whole = true; paid = true;
    }
    units[unit] = { avg: dist ? (used / dist) * 100 : 0, last: points.at(-1)?.per || 0, perKm: paidKm ? spent / paidKm : 0, price: priced.at(-1)?.price || 0, currency, points };
  }
  return { fills, units };
}

// Účtenka z pumpy nebo z nabíječky. Jen „spíš ano“: druh jde v záznamu hned změnit.
const PUMP = /benzin|naft|natural ?9|diesel|gasolin|gasoil|gasole|gazole|gasolio|petrol|paliv|pohonne hmot|phm|kraftstoff|carburant|combust|akaryakit|tankov|tankowan|super ?95|e10|sp9[58]|a-?9[25]\b|kwh|бензин|дизел|пальн|بنزين|وقود|ديزل|पेट्रोल|डीज़ल/u;
const NOT_PUMP = /olej|\boil\b|motorol|huile|olio|aceite|filt|olie|оли[вї]|زيت|तेल/u;
const textOf = (r) => [r?.product, r?.note, ...(r?.lines || []).map((l) => l?.name)].filter(Boolean).join(" | ").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export function isFuelDoc(r) { const s = textOf(r); return PUMP.test(s) && !NOT_PUMP.test(s); }
/** Množství z textu účtenky („Natural 95 42,15 l“): {liters, unit} nebo {} */
export function fuelQty(r) {
  const m = /(\d{1,3}[.,]\d{1,3})\s*(l|ltr|litr\w*|liter\w*|kwh)(?![\p{L}])/u.exec(textOf(r));
  return m ? { liters: Number(m[1].replace(",", ".")), unit: m[2] === "kwh" ? "kWh" : "l" } : {};
}
