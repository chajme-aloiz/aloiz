// Výdaje (22. 12. 2026): čisté funkce bez databáze, používá je server (lib/expenses-server.ts) i aplikace (lib/aloiz-app.js).
// Pohyb: {id, src, day, amount, cur, name, cat, kid, …}. Částka má znaménko: minus = odešlo, plus = přišlo.
// Vrácené peníze jsou plus v kategorii výdaje (výdaj sníží). „income“ je ostatní příjem, „move“ se nepočítá (převod mezi vlastními účty).
import { step, addDays, addMonths, isBill, isAdv, advPlan, payDays } from "./subs.js";
import { occurrences } from "./repeat.js";

/** Dvanáct pevných kategorií výdajů, v pořadí pro výběr */
export const EX_CATS = ["food", "house", "kids", "car", "health", "eat", "fun", "clothes", "subs", "adv", "bills", "other"];
/** Pevné kategorie příjmů: práce, business, dar, ostatní (sem spadne příjem, který nikdo nezařadil) */
export const EX_INS = ["i-work", "i-business", "i-gift", "income"];
export const EX_ALL = [...EX_CATS, ...EX_INS, "move"];
/** Vlastní kategorie rodiny {id, name}: „c-…“ výdaj, „i-…“ příjem. Druh je poznat z čísla. */
export const OWN_CAT = /^[ci]-[0-9a-f]{8}$/, OWN_MAX = 40, OWN_NAME = 30;
export const isIncome = c => c === "income" || String(c || "").startsWith("i-");
/** Vybavení domu a zahrada je od 23. 12. 2026 součást Domácnosti. Uložená data se nepřepisují, stará kategorie se převede při čtení. */
export const nowCat = c => c === "home" ? "house" : c;
/** Limity podle kategorií: {food: 5000, …}, limit zrušené kategorie se přičte k té, do které patří */
export const nowLimits = by => { const out = {}; for (const c in by) out[nowCat(c)] = (out[nowCat(c)] || 0) + by[c]; return out; };
/** Smazaná nebo cizí vlastní kategorie: pohyb spadne do Ostatních, příjem do Příjmu */
export const realCat = (c, own) => !c || EX_ALL.includes(c) || own.some(x => x.id === c) ? c : isIncome(c) ? "income" : "other";
/** Sem padá, co nikam nepatří: jde přejmenovat, smazat ne */
export const EX_KEEP = ["other", "income"];
/** Kategorie, do které pohyb patří teď. Uložená data se nepřepisují: gone = {smazaná: kam se její pohyby přesunuly}.
 *  @param {string | undefined} c @param {{cats?: {id: string, name: string}[], gone?: Record<string, string>}} [book] @returns {string} */
export function liveCat(c, {cats = [], gone = {}} = {}){
  c = nowCat(c);
  for (let i = 0; i < 100 && Object.hasOwn(gone, c); i++) c = gone[c];
  return realCat(c, cats);
}
/** Pohyb skončil v Ostatních jen proto, že jeho kategorie zmizela, nikdo ho tam nezařadil
 *  @param {string | undefined} c @param {{cats?: {id: string, name: string}[], gone?: Record<string, string>}} [book] */
export const lostCat = (c, book) => !!c && !EX_KEEP.includes(c) && EX_KEEP.includes(liveCat(c, book));
/** Nejvíc pohybů v jednom výpisu a velikost souboru */
// Strop pro všechny; kolik smí účet, říká jeho tarif (TIERS[..].statement v lib/plans.js)
export const EX_MAX = 1500, EX_BYTES = 5_000_000;

const strip = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Název obchodu pro porovnání: bez diakritiky, čísel pobočky, s.r.o. a teček („ALBERT 0123, s.r.o.“ = „albert“) */
export const shopKey = s => strip(s).replace(/\bo2\b/g, "otwo").replace(/\b(s\.? ?r\.? ?o\.?|a\. ?s\.?|spol\.?|www\.?)(?![a-z])/g, " ").replace(/[^\p{L}]+/gu, " ").trim().slice(0, 60);

// Známé obchody: začátek názvu (nebo celé slovo uvnitř) → kategorie. Co tu není, zařadí AI nebo člověk.
const KNOWN = {
  food: "albert|lidl|kaufland|tesco|billa|penny|globus|coop|rohlik|kosik cz|makro|norma|cukrarstvi|hruska|zabka|flop|jip|biedronka|aldi|spar|interspar|rewe|edeka|carrefour|auchan|mercadona|terno|cba|kraj potraviny|potraviny|pekarna|pekarstvi|reznictvi|maso uzeniny|ovoce zelenina|sklizeno|marks spencer food",
  house: "dm drogerie|dm drogeriemarkt|rossmann|teta drogerie|teta|dm|drogerie|ikea|jysk|obi|hornbach|bauhaus|mountfield|xxxlutz|mobelix|asko nabytek|sconto|uni hobby|baumax|pepco|tedi|action",
  kids: "skolni jidelna|materska skola|zakladni skola|ms|zs|strava cz|dracik|pompo|bambule|lego|sparkys|dum deti|ddm|plavecka skola|smyk|gymnazium|zakladni umelecka skola|zus",
  car: "benzina|orlen|shell|omv|mol|eurooil|euro oil|robin oil|tank ono|circle k|ceske drahy|cd cz|regiojet|student agency|leo express|dopravni podnik|dpp|dpmb|pid litacka|litacka|idos|flixbus|bolt|uber|liftago|parkovani|parking|mpla|edalnice|ceska kancelar pojistitelu|autoservis|pneuservis|stk|easypark|cs prim|cs orlen|pidlitacka|ono",
  health: "lekarna|dr max|benu|pilulka|nemocnice|poliklinika|zubni|stomatologie|optika|fielmann|zdravotni pojistovna|vzp|ordinace|pharmacy|apotheke",
  eat: "restaurace|restaurant|restauracia|restauracja|restaurante|ristorante|trattoria|gasthaus|hospoda|hostinec|pivnice|pivovar|popeyes|pizzerie|pizzeria|pizza|kebab|sushi|burger|bufet|mcdonald s|mcdonalds|mc donald s|kfc|burger king|starbucks|costa coffee|kavarna|cafe|coffee|bistro|wolt|foodora|dame jidlo|bageterie boulevard|subway",
  fun: "knihy dobrovsky|knihydobrovsky|luxor|cinema city|cinestar|premiere cinemas|kino|divadlo|zoo|aquapark|aquapalace|ticketmaster|ticketportal|goout|steam|playstation|nintendo|booking com|airbnb|hotel|muzeum|decathlon|sportisimo",
  clothes: "h m|zara|c a|reserved|sinsay|sin say|kik|takko|new yorker|primark|bata|deichmann|ccc|zalando|about you|bonprix|lindex|gate|orsay|marks spencer|humanic|vinted|eobuv|cropp|house|mohito|answear|textile house|secondhand|second hand|only|hm",
  subs: "netflix|spotify|hbo max|hbo|max com|disney plus|disneyplus|disney|youtube|youtubepremium|apple com bill|apple com|itunes|google one|google play|google storage|icloud|voyo|skyshowtime|microsoft|adobe|openai|chatgpt|anthropic|claude ai|audible|canva|dropbox|amazon prime|prima plus|oneplay",
  adv: "cez|e on|eon|prazska energetika|pre|moje pre|innogy|mnd|centropol|bohemia energy|prazske vodovody|vodovody|veolia|teplarna|tepelne hospodarstvi",
  bills: "svj|bytove druzstvo|hypoteka|uver|najem|otwo|t mobile|tmobile|vodafone|skylink|upc|kooperativa|allianz|generali|uniqa|csob pojistovna|ceska podnikatelska pojistovna",
  other: "alza|alza cz|czc|datart|electro world|mall|mall cz|allegro|aliexpress|temu|amazon|ceska posta|zasilkovna|packeta|ppl|dpd|gls",
};
const RULES = Object.entries(KNOWN).flatMap(([cat, list]) => list.split("|").map(k => [k, cat])).sort((a, b) => b[0].length - a[0].length);
/** Kategorie známého obchodu, nebo "" */
export function knownShop(name){
  const n = " " + shopKey(name) + " ";
  // Krátké zkratky (cd, pre, mol…) jen na začátku názvu, delší i uprostřed („Platba Netflix“)
  const hit = RULES.find(([k]) => k.length <= 4 ? n.startsWith(" " + k + " ") : n.includes(" " + k + " "));
  return hit ? hit[1] : "";
}

/** Kam pohyb patří: oprava od rodiny, známý obchod, dřívější odhad AI. "" = nevím. rules = {shopKey: {c, ai}} */
export function sortMove(name, amount, rules = {}){
  const r = Object.hasOwn(rules, shopKey(name)) ? rules[shopKey(name)] : null;
  const fits = r && !(isIncome(r.c) && amount < 0);
  if (fits && !r.ai) return r.c;
  return knownShop(name) || (fits ? r.c : "") || (amount > 0 ? "income" : "");
}

/** Výdaj, který spadl do Ostatních a člověk ho tam sám nedal (ani u toho pohybu, ani pravidlem pro obchod) */
export function isUnsorted(m, rules = {}){
  if (m.cat !== "other" || m.fix) return false;
  const k = shopKey(m.name), r = Object.hasOwn(rules, k) ? rules[k] : null;
  return !(r && !r.ai && r.c === "other");
}

/** Co nestojí v běžné kategorii: "move" = nepočítá se, "back" = vrácené peníze, "none" = bez kategorie, "" = zařazený pohyb */
export function asideOf(m, rules = {}){
  if (m.cat === "move") return "move";
  if (m.amount > 0 && !isIncome(m.cat)) return "back";
  return isUnsorted(m, rules) ? "none" : "";
}

/** Pohyby, u kterých si nikdo není jistý (cat ""), po obchodech; nejvíc utracené první. [{key, name, cur, n, sum, ids}] */
export function askGroups(list, max = 5){
  const groups = new Map();
  for (const m of list){
    const key = shopKey(m.name); if (!key) continue;
    const g = groups.get(key + m.cur) || {key, name: m.name, cur: m.cur, n: 0, sum: 0, ids: []};
    g.n++; g.sum += m.amount; if (m.id) g.ids.push(m.id);
    groups.set(key + m.cur, g);
  }
  return [...groups.values()].sort((a, b) => a.sum - b.sum).slice(0, max);
}

/** Součty po měnách: {CZK: {in, out, by: {food: 120, …}, inBy: {income: 5000, …}}}. Kladné „out“ = utraceno. */
export function sums(list){
  const res = {};
  for (const m of list){
    if (m.cat === "move") continue;
    const s = res[m.cur] ||= {in: 0, out: 0, by: {}, inBy: {}};
    if (isIncome(m.cat)){ s.in += m.amount; s.inBy[m.cat] = (s.inBy[m.cat] || 0) + m.amount; }
    else { s.out -= m.amount; s.by[m.cat] = (s.by[m.cat] || 0) - m.amount; }
  }
  const r2 = n => Math.round(n * 100) / 100;
  for (const s of Object.values(res)){ s.in = r2(s.in); s.out = r2(s.out); for (const o of [s.by, s.inBy]) for (const k in o) o[k] = r2(o[k]); }
  return res;
}
/** Od kolika procent se ozveme, že se limit blíží (uživatel 30. 12.) */
export const LIMIT_NEAR = 0.8;
/** Které kategorie měsíční limit překročily a které se k němu blíží. Každá zpráva nejvýš jednou za měsíc a kategorii;
 *  l = {by: limity, told: kdy se psalo o překročení, near: kdy o blížení}, by = útrata měsíce */
export function limitNews(l, by, month){
  const cats = Object.keys(l.by), told = c => l.told?.[c] === month;
  return {over: cats.filter(c => (by[c] || 0) > l.by[c] && !told(c)),
    near: cats.filter(c => (by[c] || 0) >= l.by[c] * LIMIT_NEAR && (by[c] || 0) <= l.by[c] && !told(c) && l.near?.[c] !== month)};
}

const dayDiff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
const alike = (a, b) => { const x = shopKey(a), y = shopKey(b); return !!x && !!y && (x === y || x.startsWith(y) || y.startsWith(x)); };
const absorb = (keep, gone) => {
  keep.also = [...(keep.also || []), {id: gone.id, src: gone.src, ref: gone.ref, name: gone.name}, ...(gone.also || [])];
  if (!keep.fix && (gone.fix || keep.cat === "other")) { keep.cat = gone.cat; keep.fix = keep.fix || gone.fix; delete keep.ask; }
  if (!keep.kid) keep.kid = gone.kid || "";
  if (!keep.name) keep.name = gone.name;
  // Banka zná jen obchod, co se koupilo ví účtenka nebo poznámka
  if (!keep.what && gone.what) keep.what = gone.what;
  if (!keep.note && gone.note) keep.note = gone.note;
};
/**
 * Nic dvakrát: tatáž platba z účtenky, servisní knihy, úkolu nebo předplatného a z výpisu je jeden pohyb.
 * Stejná částka a měna a blízké datum; ručně zapsaný výdaj jen když sedí i název (dvě stovky v hotovosti nejsou jedna).
 * Co člověk označil jako různé (split), se nespojuje. Spojené pohyby jsou v „also“.
 */
export function mergeMoves(moves){
  const list = moves.map(m => ({...m})).sort((a, b) => a.day.localeCompare(b.day) || String(a.id).localeCompare(String(b.id)));
  const same = (a, b) => a.cur === b.cur && Math.round(a.amount * 100) === Math.round(b.amount * 100) && a.amount !== 0;
  const out = [], used = new Set();
  // 1. automatické mezi sebou (doklad ze servisu je v Účtenkách i v Autě)
  for (const src of ["rc", "car", "task", "sub"]) for (const m of list.filter(x => x.src === src)){
    const twin = m.split ? null : out.find(o => o.src !== src && !o.split && same(o, m) && !(o.also || []).some(x => x.src === src)
      && ((m.source && m.source === o.source) || [m.due || m.day, m.day].some(x => [o.due || o.day, o.day].some(y => Math.abs(dayDiff(x, y)) <= 3))));
    if (twin) absorb(twin, m); else out.push(m);
  }
  const autos = [...out, ...list.filter(x => x.src === "manual")];
  // 2. s výpisem: banka účtuje pár dní po nákupu, úkol s platbou bývá zaplacený i dlouho před termínem
  const result = [];
  for (const c of list.filter(x => x.src === "csv")){
    let best = null, gap = 99;
    for (const a of autos){
      if (used.has(a) || a.split || a.cash || !same(a, c)) continue; // hotovost ve výpisu není
      const [lo, hi] = a.src === "task" ? [-14, 7] : a.src === "sub" ? [-3, 7] : [-1, 6];
      // Úkol má den zaplacení i termín (due), s bankou stačí sednout jednomu z nich
      const d = [a.day, a.due || a.day].map(x => dayDiff(c.day, x)).sort((x, y) => (x < lo || x > hi) - (y < lo || y > hi) || Math.abs(x) - Math.abs(y))[0];
      if (d < lo || d > hi || (a.src === "manual" && !alike(a.name, c.name) && !(a.amount >= 1000 && Math.abs(d) <= 4))) continue;
      if (Math.abs(d) < gap){ best = a; gap = Math.abs(d); }
    }
    if (best){ used.add(best); absorb(c, best); }
    result.push(c);
  }
  return [...result, ...autos.filter(a => !used.has(a))].sort((a, b) => b.day.localeCompare(a.day) || String(a.id).localeCompare(String(b.id)));
}

/** Kategorie platby podle druhu: záloha (energie), předplatné (Netflix), nebo pravidelná platba (telefon) */
export const subCat = c => isAdv({category: c}) ? "adv" : isBill(c) ? "bills" : "subs";
/** Proběhlé platby předplatného od data from do dneška: [{day, key}]. key = jedna platba za období, i když se den posune. */
export function subPayments(s, from, today){
  // Zálohy s rozpisem se samy nezapisují: první se často platí dohromady s nedoplatkem a s výpisem by se počítala dvakrát
  if (advPlan(s).length || !/^\d{4}-\d{2}-\d{2}$/.test(s.next_pay || "")) return [];
  const end = s.auto_renew === false && s.contract_until && s.contract_until < today ? s.contract_until : today;
  const known = ["week", "month", "quarter", "half", "year"].includes(s.period), out = [];
  if (!known) return s.next_pay >= from && s.next_pay <= end ? [{day: s.next_pay, key: s.next_pay.slice(0, 7)}] : [];
  // next_pay se ukládá i dopředu, proto se jde od ní zpátky i vpřed
  let k = 0; while (step(s.next_pay, s.period, k) > from && k > -600) k--;
  for (; k < 600; k++){
    const day = step(s.next_pay, s.period, k);
    if (day > end) break;
    if (day >= from) out.push({day, key: s.period === "week" ? day : day.slice(0, 7)});
  }
  return out.slice(-120);
}
/** Rozsah dní, který je potřeba načíst, aby se i na přelomu měsíce poznaly dvojí pohyby */
export const monthRange = month => ({from: addDays(month + "-01", -21), to: addDays(month + "-28", 24)});

/** Předchozí měsíc pro srovnání. Běžící měsíc se srovnává ke stejnému dni, uzavřený celý. */
export function compareTo(month, today){
  const day = month === today.slice(0, 7) ? today.slice(8) : "31";
  return {prev: addMonths(month + "-01", -1).slice(0, 7), day};
}

/** Úkol s platbou, který tuhle zálohu už nese: připomínka Zálohy, nebo úkol ze stejné faktury (i dohromady s nedoplatkem) */
export const advTask = (items, s, day) => items.find(i => i.kind === "pay" && i.date && !i.repeat && Math.abs(dayDiff(i.date, day)) <= 7 && ((s.task_id && i.id === s.task_id) || (s.source_id && i.sourceId === s.source_id)));
/** Co rodinu čeká k zaplacení od from do to: nesplněné úkoly s platbou (i školní) a pravidelné platby. Tatáž platba z obou jen jednou. */
export function ahead(items, subs, from, to){
  const out = [];
  for (const s of subs){
    if (s.approval_required) continue;
    for (const p of payDays(s, from, to)) if (!isAdv(s) || !advTask(items, s, p.day)) out.push({src: "sub", id: s.id, day: p.day, amount: p.amount, cur: s.currency || "CZK", name: s.name});
  }
  const known = [...out];
  for (const i of items){
    const amount = Number(i.pay?.amount);
    if (i.kind !== "pay" || i.done || !(amount > 0) || !i.date) continue;
    const cur = i.pay.currency || "CZK", done = i.doneDates || [];
    for (const day of occurrences(i.repeat, i.date, from, to, i.until, i.skip || [])){
      if (done.includes(day) || known.some(x => x.cur === cur && x.amount === amount && Math.abs(dayDiff(x.day, day)) <= 7)) continue;
      out.push({src: "task", id: i.id, day, amount, cur, name: i.title});
    }
  }
  return out.sort((a, b) => a.day.localeCompare(b.day));
}
/** Pohyby podle otázky: {from, to, type: out|in|left, cat, kid, shop} */
export function pick(list, q){
  const shop = shopKey(q.shop);
  return list.filter(m => m.cat !== "move" && m.day >= q.from && m.day <= q.to && (q.type === "left" || (q.type === "in") === isIncome(m.cat))
    && (!q.cat || m.cat === q.cat) && (!q.kid || m.kid === q.kid) && (!shop || (" " + shopKey(m.name)).includes(" " + shop)));
}
