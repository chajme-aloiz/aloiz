// Hledání v Častých otázkách: bez diakritiky a podle začátku slova, ať „babička“ najde i „babičku“ a „babičce“.
export const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Začátek slova bez koncovky: krátká slova musí sedět celá, u delších se usekne až třetina (nejvýš 3 písmena).
const stem = w => w.length < 5 ? w : w.slice(0, Math.max(4, w.length - Math.min(3, Math.floor(w.length / 3))));
const wordsOf = s => norm(s).split(/[^\p{L}\p{N}\p{M}]+/u).filter(Boolean);
/** Najde se text, když obsahuje každé hledané slovo tak, jak je, nebo slovo se stejným začátkem. */
export function faqHit(text, q){
  const t = norm(text), words = wordsOf(t);
  return norm(q).split(/\s+/).filter(Boolean).every(w => t.includes(w) || wordsOf(w).every(p => { const s = stem(p); return words.some(x => x.startsWith(s) && Math.abs(x.length - p.length) <= 4); }));
}
