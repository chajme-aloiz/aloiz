// Měny zemí, kde se mluví některým z 15 jazyků aplikace (Kapesné a Výdaje).
// Hodnota = obvyklé malé kapesné, tedy krok posuvníku v Kapesném.
const UNITS = {
  CZK:50, EUR:2, PLN:10, GBP:2, USD:2, CHF:2, HUF:500, TRY:50, BRL:10, INR:50, IDR:10000, VND:10000, UAH:50, AED:10, SAR:10,
  // angličtina
  CAD:2, AUD:2, NZD:2, ZAR:20, SGD:2, NGN:1000, KES:100, GHS:10,
  // španělština
  MXN:20, ARS:1000, COP:5000, CLP:1000, PEN:5, UYU:50, BOB:10, PYG:5000, GTQ:10, HNL:20, NIO:50, CRC:500, DOP:50, CUP:50, VES:50,
  // francouzština
  XOF:500, XAF:500,
  // portugalština
  AOA:1000, MZN:50, CVE:100,
  // arabština
  EGP:20, QAR:5, KWD:1, BHD:1, OMR:1, JOD:1, IQD:1000, LBP:50000, SYP:10000, YER:500, SDG:1000, LYD:5, TND:5, DZD:200, MAD:10, MRU:20,
};
export const CURS = Object.keys(UNITS);
export const curUnit = cur => UNITS[cur] || 10;

const EURO = "SK DE AT ES FR IT PT IE BE LU NL FI GR SI HR MT CY EE LV LT MC SM VA AD";
const LANDS = {CZ:"CZK", PL:"PLN", GB:"GBP", US:"USD", CH:"CHF", LI:"CHF", HU:"HUF", TR:"TRY", BR:"BRL", IN:"INR", ID:"IDR", VN:"VND", UA:"UAH", AE:"AED", SA:"SAR",
  CA:"CAD", AU:"AUD", NZ:"NZD", ZA:"ZAR", SG:"SGD", NG:"NGN", KE:"KES", GH:"GHS",
  MX:"MXN", AR:"ARS", CO:"COP", CL:"CLP", PE:"PEN", UY:"UYU", BO:"BOB", PY:"PYG", GT:"GTQ", HN:"HNL", NI:"NIO", CR:"CRC", DO:"DOP", CU:"CUP", VE:"VES", EC:"USD", SV:"USD", PA:"USD", PR:"USD",
  SN:"XOF", CI:"XOF", ML:"XOF", BF:"XOF", BJ:"XOF", TG:"XOF", NE:"XOF", GW:"XOF", CM:"XAF", GA:"XAF", CG:"XAF", TD:"XAF", CF:"XAF", GQ:"XAF",
  AO:"AOA", MZ:"MZN", CV:"CVE",
  EG:"EGP", QA:"QAR", KW:"KWD", BH:"BHD", OM:"OMR", JO:"JOD", IQ:"IQD", LB:"LBP", SY:"SYP", YE:"YER", SD:"SDG", LY:"LYD", TN:"TND", DZ:"DZD", MA:"MAD", MR:"MRU",
  ...Object.fromEntries(EURO.split(" ").map(x => [x, "EUR"]))};
const LANGS = {cs:"CZK", sk:"EUR", en:"EUR", pl:"PLN", tr:"TRY", pt:"BRL", hi:"INR", id:"IDR", vi:"VND", uk:"UAH", ar:"SAR"};
/** Měna, kterou nabídnout jako první: podle země v nastavení telefonu, když má telefon stejný jazyk jako aplikace, jinak podle jazyka. */
export function curGuess(lang, device = []){
  for (const tag of device){ const [l, ...rest] = String(tag).split("-"), land = rest.find(x => /^[A-Z]{2}$/.test(x)); if (l === lang && LANDS[land]) return LANDS[land]; }
  return LANGS[lang] || "EUR";
}
/** Všechny měny k výběru: nejdřív používané, pak ostatní podle abecedy. Vrací [kód, název v jazyce aplikace], null je oddělovač. */
export function curList(first, locale){
  let names; try{ names = new Intl.DisplayNames(locale, {type:"currency"}); }catch{}
  const row = c => { let n = ""; try{ n = names?.of(c) || ""; }catch{} return [c, n === c ? "" : n]; };
  const top = [...new Set(first.filter(Boolean))];
  return [...top.map(row), null, ...CURS.filter(c => !top.includes(c)).sort().map(row)];
}
