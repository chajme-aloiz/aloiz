// Najít volno (Kalendář, uživatel 30. 12. 2026): hledá volné hodiny, dny, víkendy a prodloužené víkendy pro vybrané členy.
// Čisté funkce bez databáze a bez textů, používá je aplikace i dotazy (lib/ask.ts). Žádná AI.
//
// Obsazeno (busy) je jeden výskyt akce: {ids, date, endDate, time, endTime, title, key}
//   ids = členové, kterých se týká (null = všech), title "" = soukromá akce jiného člena („má něco“)
import { plusDays } from "./span.js";

export const FREE_KINDS = ["hours", "day", "weekend", "long", "days"];
export const FREE_PARTS = { any: ["08:00", "21:00"], am: ["08:00", "12:00"], pm: ["12:00", "17:00"], eve: ["17:00", "21:00"] };
export const FREE_MAX = 370; // nejdál o kolik dní dopředu se hledá
const NEAR = 2; // kolik toho smí vadit, aby to bylo ještě „skoro volno“ (celodenní nebo vícedenní akce váží 2)

const mins = t => { const m = /^(\d{2}):(\d{2})$/.exec(t || ""); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const hm = n => String(n / 60 | 0).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
/** 1 = pondělí … 7 = neděle */
const wd = d => (new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7 + 1;
const weightOf = b => b.time && !(b.endDate > b.date) ? 1 : 2;

/** Úsek dne d, který akce zabírá, v minutách [od, do); bez času celý den. null = ten den se nekoná. */
function segOf(b, d){
  const end = b.endDate > b.date ? b.endDate : b.date;
  if (d < b.date || d > end) return null;
  const s = mins(b.time), e = mins(b.endTime);
  if (end === b.date) return s === null ? [0, 1440] : [s, e !== null && e > s ? e : Math.min(1440, s + 60)];
  return [d === b.date ? s ?? 0 : 0, d === end ? e ?? 1440 : 1440];
}

/**
 * q = { kind, hours, days, from, to, part, on, vac }
 *   on: any | work | we (které dny, u hodin a dne), part: část dne (u hodin), vac: nejvýš dní dovolené (null = nezáleží)
 * ctx = { busy, today, now, stateOff(d), adults, kids: [{id, off(d), school(d) → [od, do] | null}] }
 *   adults = hledá se i pro dospělé (počítá se dovolená), kids = vybrané děti (počítá se zameškaná škola)
 * Vrací { free, near }: [{date, endDate, time, endTime, days, vac, school, hits}], hits = co vadí.
 */
export function findFree(q, ctx){
  const from = q.from > ctx.today ? q.from : ctx.today;
  const to = q.to > plusDays(from, FREE_MAX) ? plusDays(from, FREE_MAX) : q.to;
  if (!(from <= to)) return { free: [], near: [] };
  const busy = ctx.busy.filter(b => b.date <= to && (b.endDate > b.date ? b.endDate : b.date) >= from);
  const work = d => wd(d) <= 5 && !ctx.stateOff(d);
  const dayOk = d => q.on === "work" ? work(d) : q.on === "we" ? !work(d) : true;
  const all = [];
  const memo = new Map();
  const dayInfo = d => { let x = memo.get(d); if (!x){
    x = { vac: ctx.adults && work(d) ? 1 : 0, school: ctx.kids.some(k => wd(d) <= 5 && !k.off(d)) ? 1 : 0, hits: busy.filter(b => segOf(b, d)) }; memo.set(d, x); } return x; };
  // Celé dny a a+n-1
  const span = (a, n) => {
    const hits = new Map(); let vac = 0, school = 0;
    for (let k = 0; k < n; k++){ const x = dayInfo(plusDays(a, k)); vac += x.vac; school += x.school; for (const b of x.hits) hits.set(b.key, b); }
    const list = [...hits.values()].sort((x, y) => (x.date + (x.time || "")).localeCompare(y.date + (y.time || "")));
    return { date: a, endDate: n > 1 ? plusDays(a, n - 1) : "", time: "", endTime: "", days: n, vac, school, hits: list, weight: list.reduce((s, b) => s + weightOf(b), 0) };
  };
  const cost = s => ctx.adults ? s.vac : s.school;
  const vacOk = s => q.vac === null || q.vac === undefined || cost(s) <= q.vac;
  const better = (a, b) => a.weight - b.weight || cost(a) - cost(b) || b.days - a.days || a.school - b.school || a.date.localeCompare(b.date);

  if (q.kind === "hours"){
    const [w0, w1] = (FREE_PARTS[q.part] || FREE_PARTS.any).map(mins), len = Math.round((Number(q.hours) || 2) * 60);
    for (let d = from; d <= to; d = plusDays(d, 1)){
      if (!dayOk(d)) continue;
      const lo = d === ctx.today ? Math.max(w0, Math.ceil((mins(ctx.now) ?? 0) / 30) * 30) : w0;
      const segs = dayInfo(d).hits.map(b => [...segOf(b, d), b]);
      // Školu v rozvrhu dítě nevynechá: nenabízí se ani jako „skoro volno“
      const school = ctx.kids.map(k => k.school?.(d)).filter(Boolean).map(([a, b]) => [mins(a), mins(b)]);
      let best = null;
      const starts = [...new Set([lo, ...[...segs, ...school].map(s => Math.ceil(s[1] / 15) * 15), ...Array.from({ length: 32 }, (_, k) => w0 + k * 30)])]
        .filter(s => s >= lo && s + len <= w1).sort((a, b) => a - b);
      for (const s of starts){
        if (school.some(x => x[0] < s + len && s < x[1])) continue;
        const hits = segs.filter(x => x[0] < s + len && s < x[1]).map(x => x[2]), weight = hits.reduce((n, b) => n + weightOf(b), 0);
        if (!best || weight < best.weight) best = { date: d, endDate: "", time: hm(s), endTime: hm(s + len), days: 0, vac: 0, school: 0, hits, weight };
        if (!weight) break;
      }
      if (best) all.push(best);
    }
  } else if (q.kind === "day"){
    for (let d = from; d <= to; d = plusDays(d, 1)) if (dayOk(d)){ const s = span(d, 1); if (vacOk(s)) all.push(s); }
  } else if (q.kind === "weekend" || q.kind === "long"){
    for (let sat = plusDays(from, (6 - wd(from) + 7) % 7); plusDays(sat, 1) <= to; sat = plusDays(sat, 7)){
      if (q.kind === "weekend"){ all.push(span(sat, 2)); continue; }
      // Prodloužený víkend: 3 až 5 dní, sobota a neděle a k nim čtvrtek, pátek, pondělí nebo úterý; z každého víkendu jen nejlepší podoba
      const opts = [];
      for (const [a, n] of [[-2, 4], [-1, 3], [-2, 5], [-1, 4], [-1, 5], [0, 3], [0, 4]]){
        const s = plusDays(sat, a); if (s < from || plusDays(s, n - 1) > to) continue;
        const x = span(s, n); if (vacOk(x)) opts.push(x);
      }
      if (opts.length) all.push(opts.sort(better)[0]);
    }
  } else {
    const n = Math.max(2, Math.min(30, Math.round(Number(q.days) || 7))), opts = [];
    for (let d = from; plusDays(d, n - 1) <= to; d = plusDays(d, 1)){ const s = span(d, n); if (s.weight <= NEAR && vacOk(s)) opts.push(s); }
    // Překrývající se termíny jen jednou, přednost má ten lepší
    for (const s of opts.sort(better)) if (!all.some(x => s.date <= x.endDate && x.date <= s.endDate)) all.push(s);
  }
  // Prodloužené víkendy a delší volno podle výhodnosti (nejmíň dovolené, pak nejdelší a bez zameškané školy), ostatní podle toho, kolik toho vadí, a podle data
  const byDate = (a, b) => a.date.localeCompare(b.date);
  const order = ["long", "days"].includes(q.kind) ? (a, b) => cost(a) - cost(b) || b.days - a.days || a.school - b.school || a.weight - b.weight || byDate(a, b) : (a, b) => a.weight - b.weight || byDate(a, b);
  const out = l => l.map(({ weight, ...s }) => s);
  return { free: out(all.filter(s => !s.weight).sort(order)), near: out(all.filter(s => s.weight && s.weight <= NEAR).sort(order)) };
}

/**
 * Prázdniny a svátky, o kterých je u termínu potřeba vědět (uživatel 30. 12.). hols = familyHolidays pro celé hledané období.
 * U víc dní i ty, které na termín navazují přes víkend a svátky: Velikonoce pá–po = i velikonoční prázdniny ve čtvrtek.
 * Vrací položky hols, inside = zasahuje přímo do termínu.
 */
export function slotHolidays(s, hols){
  const end = s.endDate || s.date, endOf = x => x.endDate || x.date;
  let a = s.date, b = end;
  if (s.endDate){
    const rest = d => wd(d) > 5 || hols.some(x => x.kind === "state" && x.date === d);
    for (let k = 0; k < 6 && rest(plusDays(a, -1)); k++) a = plusDays(a, -1);
    for (let k = 0; k < 6 && rest(plusDays(b, 1)); k++) b = plusDays(b, 1);
    a = plusDays(a, -1); b = plusDays(b, 1);
  }
  return hols.filter(x => x.date <= b && endOf(x) >= a).map(x => ({ ...x, inside: x.date <= end && endOf(x) >= s.date }));
}

/**
 * Zabírá záznam čas? Událost ano (bez času celý den), narozeniny a výročí ne. Úkol jen s přesným časem (odvézt v 17:00),
 * ne hotový, lhůta „Nejpozději do“ ani dárek.
 */
export const takesTime = x => x.type === "udalost" ? !["bday", "anniv"].includes(x.kind || "") : !!x.time && !x.done && x.kind !== "gift" && !(x.endDate && x.endDate === x.date);
/** Výchozí hledání: prodloužený víkend na půl roku dopředu, nejvýš den dovolené */
export const freeDefaults = today => ({ kind: "long", hours: 2, days: 7, from: today, to: plusDays(today, 182), part: "eve", on: "any", vac: 1 });
