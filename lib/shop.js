// Seznam „Nákup“ (dřív „Koupit“): úkoly, ve kterých se má něco koupit. Žádný nový typ, poznáme je podle slovesa v názvu.
// Slovesa ve všech jazycích aplikace (cs, sk, pl, de, en, es, fr, it, tr, id, vi, uk; ar a hi bez hranic slov).
const WORDS = [
  // čeština, slovenština
  "koupit", "nakoupit", "dokoupit", "přikoupit", "koupím", "nakoupím", "kup", "kupte", "nakup", "nakupte", "nákup", "nakupovat",
  "kúpiť", "nakúpiť", "dokúpiť", "kúp", "kúpte", "nakúp",
  // polština
  "kupić", "kupic", "dokupić", "zakupić", "kupcie", "zakupy", "zakup",
  // němčina
  "kaufen", "einkaufen", "nachkaufen", "kauf", "kaufe",
  // angličtina
  "buy", "purchase", "groceries",
  // španělština
  "comprar", "compra", "compras",
  // francouzština
  "acheter", "racheter", "achète", "achat", "achats",
  // italština
  "comprare", "compra", "compri", "comprate", "acquistare", "acquista", "fare la spesa", "spesa",
  // turečtina
  "satın al", "satın alın", "satın alma", "alışveriş",
  // indonéština
  "beli", "belikan", "membeli", "belanja", "belanjaan",
  // vietnamština
  "mua sắm", "mua", "đi chợ",
  // ukrajinština
  "купити", "купи", "купіть", "куплю", "докупити", "докупи", "закупити", "закупи", "придбати", "придбай", "купівля", "закупівля", "покупка", "покупки",
];
const WORD_RE = new RegExp("(?<![\\p{L}\\p{N}])(" + WORDS.join("|") + ")(?![\\p{L}\\p{N}])", "iu");
const ASIAN_RE = /(ख़?रीद|ख़रीद|شراء|اشتر|اشتري)/u;
// Sloveso na začátku názvu (případně s „si“, „na“, „for“…), které v seznamu vynecháme: „Koupit plavky“ → „Plavky“
const LEAD_RE = new RegExp("^\\s*(?:" + WORDS.join("|") + ")(?![\\p{L}\\p{N}])\\s*(?:(?:si|sobie|собі)(?![\\p{L}\\p{N}])\\s*)?(?:[-–:：]\\s*)?", "iu");
const ARTICLE_RE = /^(?:a|an|the|some|des|du|de la|de l'|un|une|le|la|les|l'|unos|unas|una|il|lo|gli|uno|dei|delle)\s+/iu;
const LEAD_ASIAN_RE = /^\s*(?:شراء|اشترِ?|اشتري)(?:\s*[:：]\s*|\s+)/u;
// Sloveso na konci (němčina, turečtina, hindština): „Badehose kaufen“ → „Badehose“
const TAIL_RE = /\s+(?:kaufen|einkaufen|nachkaufen|satın al\S*|ख़?रीद\S*|ख़रीद\S*)\s*$/iu;

/** Je to úkol „koupit něco“? */
export function isShopTitle(title){
  const s = String(title || "");
  return WORD_RE.test(s) || ASIAN_RE.test(s);
}

/** Co koupit, bez úvodního slovesa: „Koupit plavky“ → „Plavky“. Když nic nezbude, vrátí původní název. */
export function shopName(title){
  const s = String(title || "").trim();
  let rest = s.replace(LEAD_RE, "").replace(LEAD_ASIAN_RE, "").replace(TAIL_RE, "").trim();
  if (rest !== s) rest = rest.replace(ARTICLE_RE, "").trim();
  if (!rest || rest === s) return s;
  return rest.charAt(0).toLocaleUpperCase() + rest.slice(1);
}

// ---------- odškrtávací seznam (uživatel 22. 12.) ----------
// Nákup „Koupit mléko, rohlíky, máslo, vejce“: položky žijí jen v názvu úkolu, takže se seznam a úkol nikdy nerozejdou.
// Vedle názvu se ukládá jen to, co už je koupené (items.pay = {bought:[…], occ}).
// Od dvou věcí, ať jde každá odškrtnout zvlášť (uživatel 31. 12., dřív od čtyř).
export const SHOP_LIST_MIN = 2;
// Čárka mezi číslicemi (1,5 l) a uvnitř závorky položky nedělí
const SEP_RE = /(?:(?<!\d),|,(?!\d)|[;\n،])(?![^()]*\))/u;
// Poslední dvě věci spojené spojkou místo čárky: „… máslo a vejce“
const LAST_AND_RE = /^(.+?)\s+(?:a|i|and|und|oraz|y|e|et|ve|dan|và|і|й|та)\s+(.+)$/iu;
const PRE_RE = new RegExp("^(.*?(?<![\\p{L}\\p{N}])(?:" + WORDS.join("|") + ")(?![\\p{L}\\p{N}])(?:\\s+(?:si|sobie|собі)(?=\\s))?[\\s-]*)(.*)$", "iu");
const PRE_ASIAN_RE = /^(\s*(?:شراء|اشترِ?|اشتري)\s+)(.*)$/u;
const norm = s => String(s || "").trim().toLocaleLowerCase();

/** Rozdělí text na jednotlivé věci. */
export function splitItems(text){
  return String(text || "").split(SEP_RE).map(x => x.trim()).filter(Boolean);
}

/** Rozloží název nákupu na začátek („Koupit “), věci a konec („ kaufen“). Když to není nákup, vrátí null. */
export function parseShop(title){
  const s = String(title || "").trim();
  if (!isShopTitle(s)) return null;
  let pre = "", rest = s, post = "";
  const tail = rest.match(TAIL_RE);
  if (tail){ post = tail[0]; rest = rest.slice(0, tail.index); }
  // „Nákup na oslavu: chleba, sýr“ – všechno před dvojtečkou je nadpis
  const colon = rest.match(/^([^,;\n]*:\s*)(.+)$/su);
  if (colon){ pre = colon[1]; rest = colon[2]; }
  else {
    const first = rest.split(SEP_RE)[0], m = first.match(PRE_RE) || first.match(PRE_ASIAN_RE);
    if (m && m[2].trim()){ pre = m[1]; rest = rest.slice(pre.length); }
  }
  const items = splitItems(rest);
  if (items.length > 2){
    const m = items[items.length-1].match(LAST_AND_RE);
    if (m) items.splice(-1, 1, m[1].trim(), m[2].trim());
  }
  return {pre, items, post};
}

/** Složí název zpátky, věci vždy oddělené čárkou. */
export const buildShop = (p, items) => (p.pre + items.join(", ") + p.post).trim();

/** Nákup s aspoň dvěma věcmi, který se otevírá jako odškrtávací seznam. */
export function isShopList(it){
  return it?.type !== "udalost" && !it?.kind && (parseShop(it?.title)?.items.length || 0) >= SHOP_LIST_MIN;
}

/** Klíče koupených věcí; u opakovaného úkolu platí jen pro jeden termín. */
export function boughtSet(it, occ = ""){
  const p = it?.pay;
  return new Set(Array.isArray(p?.bought) && (p.occ || "") === (occ || "") ? p.bought.map(norm) : []);
}
export const isBought = (set, name) => set.has(norm(name));
/** Co uložit do items.pay: jen věci, které v seznamu opravdu jsou. */
export function boughtPay(items, set, occ = ""){
  const bought = [...new Set(items.map(norm))].filter(n => set.has(n));
  return bought.length ? {bought, ...(occ ? {occ} : {})} : null;
}
/** Přidá věci na konec. Co už v seznamu je, se nezdvojí, jen se vrátí mezi nekoupené. */
export function addToShop(items, set, names){
  const out = [...items], left = new Set(set);
  for (const n of names){ left.delete(norm(n)); if (!out.some(x => norm(x) === norm(n))) out.push(n); }
  return {items: out, set: left};
}
/** Krátký název velkého nákupu do seznamů: „Koupit Brambory, kola, pifko…“. Ostatní názvy beze změny. */
export function shortShop(it, max = 3){
  if (!isShopList(it)) return it?.title || "";
  const p = parseShop(it.title);
  if (p.items.length <= max) return it.title;
  return buildShop(p, p.items.slice(0, max)).slice(0, p.post ? -p.post.length : undefined) + "…" + p.post;
}
