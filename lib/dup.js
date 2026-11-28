// Hlídání dvojí položky: stejný člen, stejný den a skoro stejný název = už to v kalendáři je.
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const words = s => new Set(norm(s).split(" ").filter(w => w.length > 2));

export function sameTitle(a, b){
  const x = norm(a), y = norm(b);
  if (!x || !y) return false;
  if (x === y || x.includes(y) || y.includes(x)) return true;
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return false;
  let both = 0; A.forEach(w => { if (B.has(w)) both++; });
  return both / Math.min(A.size, B.size) >= 0.6;
}

/** Vrátí existující položku, se kterou se nová shoduje, jinak null. existing: [{childId, date, title, type}] */
export function findDup(item, existing){
  if (!item.childId) return null;
  return existing.find(e => e.childId === item.childId && (e.date || "") === (item.date || "") && e.type === item.type && sameTitle(e.title, item.title)) || null;
}
