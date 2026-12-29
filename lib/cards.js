// Zákaznické karty: obchody, barvy a druhy kódů. Sdílí je obrazovka (lib/aloiz-app.js) a testy (scripts/cards.test.mjs).
// Kreslení kódu je v lib/card-code.js, čtení z fotky v lib/card-read.js; obojí se načte, až když je potřeba.

// home = obchody nabízené v češtině a slovenštině, world = i v ostatních jazycích. Barva je podklad karty (bílé písmo na ní musí být čitelné).
export const CARD_SHOPS = [
  {name: "Kaufland", web: "kaufland.com", color: "#C4121A", home: true, world: true},
  {name: "Lidl Plus", web: "lidl.cz", color: "#0A4A9B", home: true, world: true, also: ["lidl"]},
  {name: "Albert", web: "albert.cz", color: "#0A6EA8", home: true},
  {name: "Billa", web: "billa.cz", color: "#B3121B", home: true},
  {name: "Tesco Clubcard", web: "itesco.cz", color: "#00488F", home: true, world: true, also: ["tesco", "clubcard"]},
  {name: "Penny", web: "penny.de", color: "#A8161C", home: true},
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
// Další obchody a podniky: název (případně „jiný název“ za svislítkem) → web kvůli logu.
// U každého je ověřené, že /api/logo jeho logo vrací (29. 12. 2026).
const MORE = `A3 Sport:a3sport.cz Action:action.com Alza:alza.cz Asko:asko-nabytek.cz Bambule:bambule.cz Baťa:bata.cz Bauhaus:bauhaus.cz Benu:benu.cz
BIM:bim.com.tr C&A:c-and-a.com Burger King:burgerking.cz Carrefour:carrefour.com CineStar:cinestar.cz Coop:coop.cz Costa Coffee|Costa:costa-coffee.cz CrossCafe:crosscafe.cz Dedoles:dedoles.cz
Deichmann:deichmann.com Dráčik:dracik.cz Edeka:edeka.de Electro World:electroworld.cz FAnn:fann.cz House:housebrand.com Hruška|Můj obchod:mojehruska.cz Humanic:humanic.net
Intersport:intersport.cz JYSK:jysk.cz KFC:kfc.cz KiK:kik.cz Knihy Dobrovský|Dobrovský:knihydobrovsky.cz Košík:kosik.cz Luxor:luxor.cz Manufaktura:manufaktura.cz
Marionnaud:marionnaud.cz Martinus:martinus.cz McDonald's|McDonalds:mcdonalds.cz Migros:migros.com.tr MOL:mol.hu Möbelix:moebelix.cz Mountfield:mountfield.cz NAY:nay.sk
New Yorker:newyorker.de OMV:omv.cz Orlen|Benzina:orlen.cz Panta Rhei:pantarhei.sk Pepco:pepco.cz Pet Center:petcenter.cz Pilulka:pilulka.cz Planeo:planeo.cz
Reserved:reserved.com Rewe:rewe.de Rohlík:rohlik.cz Shell:shell.cz SIKO:siko.cz Sportisimo:sportisimo.cz Starbucks:starbucks.com Super zoo|Superzoo:superzoo.cz
Tchibo:tchibo.cz TEDi:tedi.com Terno:terno.sk UGO:ugo.cz Vapiano:vapiano.cz XXXLutz:xxxlutz.cz Yves Rocher:yves-rocher.cz Zara:zara.com Żabka|Zabka:zabka.pl`
  .match(/\S[^:]*:\S+/g).map(x => x.split(":")).map(([n, web]) => { const [name, ...also] = n.split("|"); return {name, web, also}; });
const plain = s => String(s || "").toLowerCase().normalize("NFD").replace(/[^\p{L}\p{N}& ]/gu, "").replace(/\s+/g, " ").trim();
const starts = (s, w) => s === w || s.startsWith(w + " ");

/** Známý obchod podle názvu karty („kaufland“, „Lidl Plus“, „Tesco mamka“), nebo null. */
export function cardShop(name){
  const n = plain(name);
  return n ? [...CARD_SHOPS, ...MORE].find(s => [s.name, ...(s.also || [])].some(x => starts(n, plain(x)))) || null : null;
}
/** Sedí název přesně? („House of Burgers“ by jinak dostal logo House a nešlo by to opravit webem.) */
export const cardSure = name => { const s = cardShop(name), n = plain(name); return !!s && [s.name, ...(s.also || [])].some(x => plain(x) === n); };
const COLORS = ["#7A2E5C", "#1F5C6B", "#8A4B14", "#3D4A8A", "#2F6245", "#6B3FA0", "#8F2F3A", "#44505C"];
/** Barva karty: známý obchod svou, ostatní stálou podle názvu. */
export function cardColor(name){
  const s = cardShop(name); if (s?.color) return s.color;
  let n = 0; for (const c of plain(name)) n = (n * 31 + c.codePointAt(0)) >>> 0;
  return COLORS[n % COLORS.length];
}

/** Adresa webu bez https:// a www., nebo "" když to adresa není. */
export function cleanWeb(s){
  const d = String(s || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#\s]/)[0];
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) && d.length <= 80 ? d : "";
}
/** Odkud vzít logo karty: web, který člověk napsal, jinak známý obchod podle názvu. */
export const cardWeb = c => c.web || cardShop(c.name)?.web || "";

const ABROAD = ["BIM", "Migros", "Edeka", "Rewe", "Żabka", "Carrefour"]; // v Česku a na Slovensku nejsou
/** Názvy do roletky podle abecedy. V češtině a slovenštině místní, jinde jen mezinárodní a zahraniční. */
export const shopNames = lang => { const home = ["cs", "sk"].includes(lang);
  return [...CARD_SHOPS.filter(x => home ? x.home : x.world), ...MORE.filter(x => home ? !ABROAD.includes(x.name) : !/\.(cz|sk)$/.test(x.web) || ["Burger King", "KFC", "McDonald's", "Costa Coffee", "JYSK", "Baťa", "Bauhaus", "Shell", "OMV", "Pepco", "KiK", "Tchibo", "Yves Rocher"].includes(x.name))]
    .map(x => x.name).sort((a, b) => a.localeCompare(b, lang)); };
/** Může přečtený kód být zákaznická karta? Odkazy, platby, vizitky a Wi-Fi ne, náhodné krátké čtení taky ne. */
export const cardLike = ({code}) => { const s = String(code || "").trim(); return s.length >= 6 && (s.length <= 100 || DM.test(s)) && !/^(https?:|www\.|SPD\*|SPC\s|BCD\s|BEGIN:|WIFI:|MATMSG:|mailto:|tel:|sms(to)?:|geo:|otpauth:|bitcoin:|upi:)/i.test(s); };
// QR karty Lidl Plus: 18 číslic od 772, vytištěných je jen prvních 17 (podle jedné skutečné karty, 29. 12. 2026)
const LIDL = /^(772\d{14})\d$/;
// QR karty dm: 13 číslic „dm zákaznická karta“, za nimi dlouhý šifrovaný konec (178 znaků, 29. 12. 2026)
const DM = /^(2\d{12})[0-9a-f]{120,}$/;
// QR karty Můj Albert: 9969 a 16 písmen a číslic, nad kódem je vidět jen posledních 5 (29. 12. 2026)
const ALBERT = /^9969(?=.*[A-Za-z])[A-Za-z0-9]{11}([A-Za-z0-9]{5})$/;
/**
 * Číslo, jaké člověk vidí v aplikaci obchodu. V QR kódu bývá něco navíc, co by jen mátlo (uživatel 29. 12.); kreslí se vždy celý kód.
 * Kaufland: „KQR00001:203105385853“ → 105385853 (sám ukazuje 105385XXX). Co neznám, zůstane beze změny.
 */
export function printedCode(code, format){
  if (format !== "qr") return code;
  return (/^KQR\d+:\d{3}(\d{9})$/.exec(code) || LIDL.exec(code) || DM.exec(code) || ALBERT.exec(code))?.[1] || code;
}
/** Obchod podle kódu nebo podle toho, co k obrázku člověk napsal, jinak "". Kódy Kauflandu začínají KQR. */
export const cardName = (code, note) => /^KQR\d/.test(code) ? "Kaufland" : cardShop(note)?.name || (LIDL.test(code) ? "Lidl Plus" : DM.test(code) ? "dm" : ALBERT.test(code) ? "Albert" : "");

// Názvy, které jsou i běžné slovo: platí, jen když na řádku stojí samy
const COMMON = ["Action", "House", "Shell", "Coop", "Makro", "Reserved", "Luxor", "Globus", "Costa", "metro", "Můj obchod"];
/**
 * Obchod podle textu přečteného z obrázku karty, jinak "". Vyhrává název napsaný největším písmem.
 * Názvy do 4 písmen musí sedět i velikostí písmen („dm“ ano, „DM“ v jiném textu ne).
 * @param {{text: string, h: number}[]} lines
 */
export function shopInText(lines){
  let best = null;
  for (const {text, h} of lines) for (const s of [...CARD_SHOPS, ...MORE]) for (const name of [s.name, ...(s.also || [])]){
    const n = plain(name), line = plain(text); if (!n) continue;
    const words = text.split(/[^\p{L}\p{N}&]+/u);
    const hit = COMMON.includes(name) ? line === n : n.length <= 4 ? words.includes(name) : (" " + line + " ").includes(" " + n + " ");
    if (hit && (!best || h > best.h * 1.05)) best = {name: s.name, h};
  }
  return best?.name || "";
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
