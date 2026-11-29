// Kolize v kalendáři: dvě akce ve stejnou dobu.
// Konec akce zatím neukládáme, proto počítáme, že akce trvá hodinu.
export const SLOT_MIN = 60;

const mins = t => { const m = /^(\d{2}):(\d{2})$/.exec(t || ""); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const idOf = x => (x._base ? x._base.id : x.id) + "@" + x.date;

/**
 * Najde kolize mezi událostmi s časem.
 * list: výskyty [{id, childId, type, title, date, time, place}] (opakované akce už rozbalené)
 * adults: id členů rodiny, kteří jsou dospělí a mohou odvézt (prázdné = nevíme)
 * Vrací [{kind: "same" | "nobody" | "overlap", date, time, childId?, items, key}]
 *  - same: jeden člen má dvě akce ve stejnou dobu
 *  - nobody: dětí na různých místech je víc než volných dospělých
 *  - overlap: víc dětí ve stejnou dobu, a nevíme, kdo je dospělý
 */
export function findClashes(list, adults = []) {
  const out = [];
  const byDate = new Map();
  for (const x of list) {
    if (x.type !== "udalost" || !x.date || mins(x.time) === null) continue;
    if (!byDate.has(x.date)) byDate.set(x.date, []);
    byDate.get(x.date).push(x);
  }
  const adultSet = new Set(adults.filter(Boolean));
  for (const [date, evs] of byDate) {
    evs.sort((a, b) => mins(a.time) - mins(b.time));
    // Skupiny akcí, které se časově překrývají
    const groups = [];
    let cur = null, curEnd = -1;
    for (const e of evs) {
      const s = mins(e.time);
      if (cur && s < curEnd) { cur.push(e); curEnd = Math.max(curEnd, s + SLOT_MIN); }
      else { cur = [e]; curEnd = s + SLOT_MIN; groups.push(cur); }
    }
    for (const g of groups) {
      if (g.length < 2) continue;
      const time = g[0].time;
      const key = (items) => date + ":" + items.map(idOf).sort().join(",");
      // Jeden člen, dvě různé akce
      const per = new Map();
      for (const e of g) { if (!e.childId) continue; if (!per.has(e.childId)) per.set(e.childId, []); per.get(e.childId).push(e); }
      for (const [childId, items] of per) {
        const diff = uniq(items);
        if (diff.length >= 2 && overlaps(diff)) out.push({ kind: "same", date, time: diff[0].time, childId, items: diff, key: key(diff) });
      }
      // Odvoz: každé dítě na akci potřebuje jednoho volného dospělého
      const kids = uniq(g.filter(e => e.childId && !adultSet.has(e.childId)));
      const oneEach = [...new Map(kids.map(e => [e.childId, e])).values()];
      if (!oneEach.length) continue;
      if (adultSet.size) {
        const busyEv = g.filter(e => adultSet.has(e.childId));
        const free = adultSet.size - new Set(busyEv.map(e => e.childId)).size;
        if (oneEach.length > free) {
          const items = [...oneEach, ...busyEv];
          if (items.length >= 2) out.push({ kind: "nobody", date, time, items, key: key(items) });
        }
      } else if (oneEach.length >= 2) {
        out.push({ kind: "overlap", date, time, items: oneEach, key: key(oneEach) });
      }
    }
  }
  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

// Stejná akce víc dětí (např. obě jdou na stejný turnaj) je jeden odvoz
function uniq(items) {
  const seen = new Map();
  for (const e of items) {
    const k = norm(e.title) + "|" + e.time + "|" + norm(e.place);
    if (!seen.has(k)) seen.set(k, e);
  }
  return [...seen.values()];
}
function overlaps(items) {
  const t = items.map(e => mins(e.time)).sort((a, b) => a - b);
  return t.some((v, k) => k > 0 && v - t[k - 1] < SLOT_MIN);
}

/** Kolize, kterých se týká položka (podle id a data) */
export function clashesOf(item, clashes) {
  const id = item._base ? item._base.id : item.id;
  return clashes.filter(c => c.items.some(x => (x._base ? x._base.id : x.id) === id && (!item.date || x.date === item.date)));
}
