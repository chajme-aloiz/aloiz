// Zákaznické karty: obchody, barvy a druhy kódů. Sdílí je obrazovka (lib/aloiz-app.js) a testy (scripts/cards.test.mjs).
// Kreslení kódu je v lib/card-code.js, čtení z fotky v lib/card-read.js; obojí se načte, až když je potřeba.

// home = obchody nabízené v češtině a slovenštině, world = i v ostatních jazycích. Barva je podklad karty (bílé písmo na ní musí být čitelné).
export const CARD_SHOPS = [
  {name: "Kaufland", web: "kaufland.cz", color: "#C4121A", home: true, world: true},
  {name: "Lidl Plus", web: "lidl.cz", color: "#0A4A9B", home: true, world: true, also: ["lidl"]},
  {name: "Albert", web: "albert.cz", color: "#0A6EA8", home: true},
  {name: "Billa", web: "billa.cz", color: "#B3121B", home: true},
  {name: "Tesco Clubcard", web: "itesco.cz", color: "#00488F", home: true, world: true, also: ["tesco", "clubcard"]},
  {name: "Penny", web: "penny.cz", color: "#A8161C", home: true},
  {name: "Globus", web: "globus.cz", color: "#2F6B1E", home: true},
  {name: "dm", web: "dm.cz", color: "#3B3F87", home: true, world: true},
  {name: "Rossmann", web: "rossmann.cz", color: "#B0101F", home: true},
  {name: "Teta", web: "tetadrogerie.cz", color: "#1F5FA8", home: true},
  {name: "Dr. Max", web: "drmax.cz", color: "#1E6B3A", home: true},
  {name: "IKEA Family", web: "ikea.com", color: "#0A4F93", home: true, world: true, also: ["ikea"]},
  {name: "Decathlon", web: "decathlon.cz", color: "#3643BA", home: true, world: true},
  {name: "Makro", web: "makro.cz", color: "#0A3C7D", home: true, also: ["metro"]},
  {name: "OBI", web: "obi.cz", color: "#B0480A", home: true},
  {name: "Hornbach", web: "hornbach.cz", color: "#B04A00", home: true},
  {name: "Sephora", web: "sephora.cz", color: "#1F1F22", home: true, world: true},
  {name: "Douglas", web: "douglas.cz", color: "#256B66", home: true},
  {name: "Notino", web: "notino.cz", color: "#8A1F4F", home: true},
  {name: "Datart", web: "datart.cz", color: "#B3131F", home: true},
  {name: "Pompo", web: "pompo.cz", color: "#A8161C", home: true},
  {name: "CCC", web: "ccc.eu", color: "#A8480A", home: true},
  {name: "H&M", web: "hm.com", color: "#A8121C", home: true, world: true},
];
const plain = s => String(s || "").toLowerCase().normalize("NFD").replace(/[^\p{L}\p{N}& ]/gu, "").replace(/\s+/g, " ").trim();
const starts = (s, w) => s === w || s.startsWith(w + " ");

/** Známý obchod podle názvu karty („kaufland“, „Lidl Plus“, „Tesco mamka“), nebo null. */
export function cardShop(name){
  const n = plain(name);
  return n ? CARD_SHOPS.find(s => [s.name, ...(s.also || [])].some(x => starts(n, plain(x)))) || null : null;
}
const COLORS = ["#7A2E5C", "#1F5C6B", "#8A4B14", "#3D4A8A", "#2F6245", "#6B3FA0", "#8F2F3A", "#44505C"];
/** Barva karty: známý obchod svou, ostatní stálou podle názvu. */
export function cardColor(name){
  const s = cardShop(name); if (s) return s.color;
  let n = 0; for (const c of plain(name)) n = (n * 31 + c.codePointAt(0)) >>> 0;
  return COLORS[n % COLORS.length];
}

/** Druhy kódů: klíč se ukládá do databáze (loyalty_cards.format). "" = jen číslo bez kódu. */
export const CODE_KINDS = [
  ["qr", "QR"], ["ean13", "EAN-13"], ["ean8", "EAN-8"], ["code128", "Code 128"], ["code39", "Code 39"], ["code93", "Code 93"],
  ["itf", "ITF"], ["codabar", "Codabar"], ["aztec", "Aztec"], ["pdf417", "PDF417"], ["datamatrix", "Data Matrix"],
];
export const is2d = k => ["qr", "aztec", "datamatrix"].includes(k);

/** Poslední číslice EAN / UPC je kontrolní. */
export function eanOk(code){
  if (!/^\d+$/.test(code)) return false;
  let sum = 0;
  for (let i = code.length - 2, w = 3; i >= 0; i--, w = 4 - w) sum += Number(code[i]) * w;
  return (10 - sum % 10) % 10 === Number(code.at(-1));
}
/** Druh kódu u ručně opsaného čísla. Čtečky berou většinu karet jako EAN-13 nebo Code 128. */
export function guessKind(code){
  if (code.length === 13 && eanOk(code)) return "ean13";
  if (code.length === 8 && eanOk(code)) return "ean8";
  return /^[\x20-\x7e]+$/.test(code) && code.length <= 40 ? "code128" : "qr";
}
/** Ručně napsané číslo: na kartě bývá po skupinách s mezerami, v kódu mezery nejsou. */
export const cleanCode = s => { const x = String(s || "").trim(); return /^[\d\s-]+$/.test(x) ? x.replace(/[\s-]/g, "") : x; };
/** Číslo pod kódem po čtyřech, ať se dá nadiktovat. */
export const showCode = s => /^\d{9,}$/.test(s) ? s.replace(/(\d{4})(?=\d)/g, "$1 ") : s;
