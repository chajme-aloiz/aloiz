// Kolize v kalendáři: dvě akce ve stejnou dobu.
// Konec akce bereme z „Do kdy“ (endDate, endTime). Když chybí, počítáme, že akce trvá hodinu.
// Vícedenní akce (škola v přírodě) zabírá celé prostřední dny, první den od začátku a poslední do konce.
import { plusDays, spanDays } from "./span.js";
export const SLOT_MIN = 60;

const mins = t => { const m = /^(\d{2}):(\d{2})$/.exec(t || ""); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const idOf = x => (x._base ? x._base.id : x.id) + "@" + x.date;

/** Vícedenní položku rozloží na jednotlivé dny (aplikace už je mívá rozložené: _start, _end). */
function days(list){
  const out = [];
  for (const x of list){
    const n = x._start ? 0 : spanDays(x.date, x.endDate);
    if (!n){ out.push(x); continue; }
    for (let k = 0; k <= n; k++) out.push({ ...x, date: plusDays(x.date, k), _start: x.date, _end: x.endDate, _base: x._base || x });
  }
  return out;
}
/** Úsek dne, který akce zabírá, v minutách [od, do). null = bez času, do kolizí nepatří. */
export function segment(x){
  if (x.kind === "sick") return null; // záznam Nemoc (dítě je doma) s ničím nekoliduje
  const start = x._start || x.date, end = x._end || x.date;
  const s0 = mins(x.time), e0 = mins(x.endTime);
  if (start === end){
    if (s0 === null) return null;
    return [s0, e0 !== null && e0 > s0 ? e0 : s0 + SLOT_MIN];
  }
  const s = x.date === start ? (s0 ?? 0) : 0;
  const e = x.date === end ? (e0 ?? 1440) : 1440;
  return [s, e > s ? e : s + SLOT_MIN];
}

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
  for (const x of days(list)) {
    if (x.type !== "udalost" || !x.date) continue;
    const seg = segment(x);
    if (!seg) continue;
    if (!byDate.has(x.date)) byDate.set(x.date, []);
    byDate.get(x.date).push({ ...x, _seg: seg });
  }
  const adultSet = new Set(adults.filter(Boolean));
  for (const [date, evs] of byDate) {
    evs.sort((a, b) => a._seg[0] - b._seg[0]);
    // Skupiny akcí, které se časově překrývají
    const groups = [];
    let cur = null, curEnd = -1;
    for (const e of evs) {
      const [s, en] = e._seg;
      if (cur && s < curEnd) { cur.push(e); curEnd = Math.max(curEnd, en); }
      else { cur = [e]; curEnd = en; groups.push(cur); }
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
    const k = norm(e.title) + "|" + (e._start || "") + "|" + e.time + "|" + norm(e.place);
    if (!seen.has(k)) seen.set(k, e);
  }
  return [...seen.values()];
}
function overlaps(items) {
  const t = items.map(e => e._seg).sort((a, b) => a[0] - b[0]);
  let end = -1;
  return t.some(([s, e], k) => { const hit = k > 0 && s < end; end = Math.max(end, e); return hit; });
}

/** Kolize, kterých se týká položka (podle id a data) */
export function clashesOf(item, clashes) {
  const id = item._base ? item._base.id : item.id;
  return clashes.filter(c => c.items.some(x => (x._base ? x._base.id : x.id) === id && (!item.date || x.date === item.date)));
}
