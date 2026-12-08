// Seznam „Koupit“: úkoly, ve kterých se má něco koupit. Žádný nový typ, poznáme je podle slovesa v názvu.
// Slovesa ve všech jazycích aplikace (cs, sk, pl, de, en, es, fr, it, tr; ar a hi bez hranic slov).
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
];
const WORD_RE = new RegExp("(?<![\\p{L}\\p{N}])(" + WORDS.join("|") + ")(?![\\p{L}\\p{N}])", "iu");
const ASIAN_RE = /(ख़?रीद|ख़रीद|شراء|اشتر|اشتري)/u;
// Sloveso na začátku názvu (případně s „si“, „na“, „for“…), které v seznamu vynecháme: „Koupit plavky“ → „Plavky“
const LEAD_RE = new RegExp("^\\s*(?:" + WORDS.join("|") + ")(?![\\p{L}\\p{N}])\\s*(?:si\\s+|sobie\\s+|-\\s*)?", "iu");
const ARTICLE_RE = /^(?:a|an|the|some|des|du|de la|de l'|un|une|le|la|les|l'|unos|unas|una|il|lo|gli|uno|dei|delle)\s+/iu;
const LEAD_ASIAN_RE = /^\s*(?:شراء|اشترِ?|اشتري)\s+/u;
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
