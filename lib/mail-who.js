// Komu patří věci z přeposlaného e-mailu.
// Osobní e-mail (balík, objednávka, faktura, rezervace…) patří tomu, komu byl původně určen,
// a když to nejde poznat, tomu, kdo ho přeposlal. „Rodiče“ jen když zdroj výslovně mluví o rodičích.

const EMAIL = /[^\s<>"'(),;:[\]]+@[^\s<>"'(),;:[\]]+\.[a-z]{2,}/gi;

/** Adresy, komu byl přeposlaný e-mail původně poslán (řádek To:/Komu:/An:… v hlavičce přeposlané zprávy). */
export function forwardedTo(text) {
  const out = [];
  const re = /^[ \t>*]*(to|komu|an|à|para|do|cc|kopie|收件人|प्रति)\s*:[ \t]*(.+)$/gim;
  let m;
  while ((m = re.exec(String(text || "")))) {
    for (const a of m[2].match(EMAIL) || []) {
      const e = a.toLowerCase();
      if (!out.includes(e)) out.push(e);
    }
  }
  return out;
}

// Zdroj výslovně mluví o rodičích, rodině nebo manželech (i v ostatních jazycích apky)
const PARENT_WORDS = /rodi[čc]|rodin|zákonn|manžel|parent|guardian|famil|eltern|erziehungsberecht|padres|tutor|parents|rodzic|父母|家长|माता|पिता|अभिभावक/i;
export const mentionsParents = (text) => PARENT_WORDS.test(String(text || ""));

/**
 * Pojistka po AI: položka „Rodiče“, která se netýká žádného dítěte, ze zdroje, který o rodičích nemluví,
 * je osobní věc adresáta (např. „vyzvedněte si balík“). Patří pak členovi owner.
 * item = položka od AI (childId, forParents, forKids), kids = členové ({id, adult}).
 */
export function ownPersonal(item, owner, kids, text) {
  if (!owner || !item.forParents || item.forKids) return item;
  const child = item.childId && kids.find((k) => k.id === item.childId && !k.adult);
  if (child || mentionsParents(text)) return item;
  return Object.assign(item, { childId: owner, forParents: false });
}

/**
 * Další adresy z pole v Nastavení (oddělené čárkou, středníkem nebo mezerou): {list, bad}.
 * Pozná jen tvar něco@doména.koncovka; jestli schránka opravdu existuje, se tu zjistit nedá.
 */
export function mailList(text) {
  const all = [...new Set(String(text || "").split(/[,;\s]+/).map((s) => s.toLowerCase()).filter(Boolean))];
  const ok = (s) => /^[^\s@<>"()]+@[^\s@.<>"()]+(\.[^\s@.<>"()]+)*\.[^\s@.\d<>"()]{2,}$/.test(s);
  return { list: all.filter(ok), bad: all.filter((s) => !ok(s)) };
}
