// Opakované akce: jak často se opakují a kdy jsou jejich termíny.
// Čisté funkce bez databáze, používá je aplikace, upozornění, kalendář (ICS) i sdílená akce.
// Pravidlo je uložené v items.repeat_rule jako text, prázdné = neopakuje se.

/** Možná pravidla v pořadí, v jakém je nabízí formulář. */
export const REPEATS = ["daily", "weekly", "biweekly", "monthly", "monthwd", "yearly"];
export const isRepeat = r => REPEATS.includes(r);

const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
const pad = n => String(n).padStart(2, "0");
const parts = d => d.split("-").map(Number);
const ymd = (y, m, d) => y + "-" + pad(m) + "-" + pad(d);
const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m = 1..12
const plus = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const diff = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
const dow = d => new Date(d + "T12:00:00Z").getUTCDay(); // 0 = neděle
/** Posun o k měsíců: [rok, měsíc] */
const addMonths = (y, m, k) => { const t = y * 12 + (m - 1) + k; return [Math.floor(t / 12), t % 12 + 1]; };

/**
 * Kolikátý je to den v týdnu v měsíci: {n, last}. n = 1..5, last = je to poslední takový den v měsíci.
 * Pátý výskyt (např. 29. 3.) bereme jako „poslední“, protože pátý není v každém měsíci.
 */
export function nthWeekday(date){
  const [y, m, d] = parts(date);
  const n = Math.ceil(d / 7);
  return { n, last: n === 5, wd: dow(date), lastPossible: d + 7 > daysIn(y, m) };
}

/** k-tý termín (k = 0 je první) podle pravidla. */
export function nth(rule, start, k){
  const [y, m, d] = parts(start);
  switch (rule){
    case "daily": return plus(start, k);
    case "weekly": return plus(start, 7 * k);
    case "biweekly": return plus(start, 14 * k);
    case "monthly": { // stejné datum, v kratším měsíci jeho poslední den (31. → 30. 4.)
      const [yy, mm] = addMonths(y, m, k);
      return ymd(yy, mm, Math.min(d, daysIn(yy, mm)));
    }
    case "monthwd": { // např. každé 2. úterý v měsíci, nebo poslední pátek
      const { n, last, wd } = nthWeekday(start);
      const [yy, mm] = addMonths(y, m, k);
      if (last){
        const end = ymd(yy, mm, daysIn(yy, mm));
        return plus(end, -((dow(end) - wd + 7) % 7));
      }
      const first = ymd(yy, mm, 1);
      return plus(first, (wd - dow(first) + 7) % 7 + 7 * (n - 1));
    }
    case "yearly": return ymd(y + k, m, Math.min(d, daysIn(y + k, m)));
    default: return k === 0 ? start : "";
  }
}

/** Odhad, kolikátý termín leží těsně před datem (aby se nemuselo počítat od začátku). */
function guess(rule, start, from){
  const n = diff(start, from);
  if (n <= 0) return 0;
  const per = { daily: 1, weekly: 7, biweekly: 14, monthly: 31, monthwd: 31, yearly: 366 }[rule] || 1;
  return Math.max(0, Math.floor(n / per) - 1);
}

/**
 * Všechny termíny od `from` do `to` (včetně), nejvýš do `until`.
 * Vynechané termíny (skip) se nevracejí. `limit` hlídá nekonečné smyčky.
 */
export function occurrences(rule, start, from, to, until = "", skip = [], limit = 1000){
  if (!isDate(start)) return [];
  if (!isRepeat(rule)) return start >= from && start <= to && !skip.includes(start) ? [start] : [];
  const end = isDate(until) && until < to ? until : to;
  const out = [];
  for (let k = guess(rule, start, from), i = 0; i < limit; k++, i++){
    const d = nth(rule, start, k);
    if (!d || d > end) break;
    if (d >= from && !skip.includes(d)) out.push(d);
  }
  return out;
}

/** Je v daný den termín? */
export const occursOn = (rule, start, day, until = "", skip = []) => occurrences(rule, start, day, day, until, skip).length > 0;

/** Nejbližší termín ode dne `from`, nebo "" když už žádný není. */
export function nextOccurrence(rule, start, from, until = "", skip = []){
  if (!isDate(start)) return "";
  if (!isRepeat(rule)) return start;
  const end = isDate(until) ? until : "9999-12-31";
  for (let k = guess(rule, start, from), i = 0; i < 2000; k++, i++){
    const d = nth(rule, start, k);
    if (!d || d > end) return "";
    if (d >= from && !skip.includes(d)) return d;
  }
  return "";
}

/** Prvních `count` termínů od `from` (náhled ve formuláři). */
export function upcoming(rule, start, from, count = 3, until = "", skip = []){
  const out = [];
  let d = from;
  while (out.length < count){
    const n = nextOccurrence(rule, start, d, until, skip);
    if (!n) break;
    out.push(n); d = plus(n, 1);
  }
  return out;
}

const BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
/** Pravidlo pro kalendář (RFC 5545), bez UNTIL. */
export function rrule(rule, start){
  switch (rule){
    case "daily": return "FREQ=DAILY";
    case "weekly": return "FREQ=WEEKLY";
    case "biweekly": return "FREQ=WEEKLY;INTERVAL=2";
    case "monthly": {
      const d = isDate(start) ? parts(start)[2] : 1;
      // 29.–31.: v kratším měsíci poslední den, stejně jako v aplikaci
      if (d < 29) return "FREQ=MONTHLY";
      const days = []; for (let x = 28; x <= d; x++) days.push(x);
      return "FREQ=MONTHLY;BYMONTHDAY=" + days.join(",") + ";BYSETPOS=-1";
    }
    case "monthwd": {
      if (!isDate(start)) return "FREQ=MONTHLY";
      const { n, last, wd } = nthWeekday(start);
      return "FREQ=MONTHLY;BYDAY=" + (last ? "-1" : n) + BYDAY[wd];
    }
    case "yearly": return "FREQ=YEARLY";
    default: return "";
  }
}

/** Krátký český popis pro AI a serverové texty. */
export function ruleCs(rule, start = ""){
  const wd = ["neděle", "pondělí", "úterý", "středa", "čtvrtek", "pátek", "sobota"];
  switch (rule){
    case "daily": return "každý den";
    case "weekly": return "každý týden";
    case "biweekly": return "každé 2 týdny";
    case "monthly": return "každý měsíc" + (isDate(start) ? ", vždy " + parts(start)[2] + "." : "");
    case "monthwd": {
      if (!isDate(start)) return "každý měsíc";
      const { n, last, wd: w } = nthWeekday(start);
      return "každý měsíc, " + (last ? "poslední " : n + ". ") + wd[w];
    }
    case "yearly": return "každý rok";
    default: return "";
  }
}

/**
 * Zmeškané termíny, které mají viset v Po termínu. list = nesplněné položky s prošlým datem; opakované mají _base a _occ.
 * Platba (nájem, splátka) se hlásí za každý zmeškaný měsíc, ostatní měsíční a roční úkoly jen naposledy zmeškaný termín.
 * Denní a týdenní (úbor na TV minulé úterý) se nehromadí, kromě plateb. Termíny před založením úkolu se nepočítají.
 */
export function lateOnly(list, dayOf){
  const last = new Map();
  for (const i of list) if (i._occ && i.date > (last.get(i._base.id) || "")) last.set(i._base.id, i.date);
  return list.filter(i => {
    if (!i._occ) return true;
    const b = i._base;
    if (i.date < dayOf(b.createdAt || 0)) return false;
    if (b.kind === "pay") return b.repeat !== "daily";
    return ["monthly", "monthwd", "yearly"].includes(b.repeat) && i.date === last.get(b.id) && !(b.doneDates || []).some(d => d > i.date);
  });
}
