// Návyky: výpočty bez obrazovky a bez databáze. Sdílí je aplikace (lib/aloiz-app.js), upozornění (lib/habits-server.ts) a testy (scripts/habits.test.mjs).
//
// Návyk (habits): kind done = splnit, count = množství za den (target), limit = nejvýš target za den, týden nebo měsíc.
// freq day = každý den, days = vybrané dny, school = ve školní dny, week | month = times libovolných dní za týden nebo měsíc.
// Zápis (habit_days): n = 1 u splněného, jinak množství nebo kolikrát; skip = den se nepočítá.
// Den bez zápisu, který už skončil, je nesplněný. U omezení se nezapsaný den bere jako dodržený.
// ctx = {sick(day), off(day)}: nemoc se nepočítá, off = ve škole je volno.

/** Od kterého tarifu modul je (1 = Pohodinda a vyšší, uživatel 1. 1. 2027). Texty hb.needPlan, plan.* a FAQ se upraví zvlášť. */
export const HABIT_TIER = 1;
export const HABIT_MAX = 50;          // víc návyků na rodinu nejde přidat
export const HABIT_LEN = [30, 66, 100];
/** @type {{sick: (d: string) => boolean, off: (d: string) => boolean}} */
const NONE = { sick: () => false, off: () => false };

const at = s => new Date(s + "T12:00:00Z");
export const addDays = (s, n) => { const d = at(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const weekday = s => at(s).getUTCDay() || 7;
export const daysBetween = (a, b) => Math.round((at(b) - at(a)) / 86400000);
export const monday = s => addDays(s, 1 - weekday(s));
const monthEnd = s => { const d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7), 0)); return d.toISOString().slice(0, 10); };

/** Nedělat (uživatel 2. 1. 2027): omezení na nulu za den. Zapisuje se jen porušení, den bez zápisu vyšel. V databázi žádný nový druh není. */
export const isAvoid = h => h.kind === "limit" && h.freq === "day" && Number(h.target) === 0;
/** Počítá se po dnech, nebo po celých týdnech a měsících? */
export const byPeriod = h => h.freq === "week" || h.freq === "month";
/** Období, do kterého den patří: [od, do] včetně. Odměna se u denních návyků dává za týden. */
export const periodOf = (h, day) => h.freq === "month" ? [day.slice(0, 7) + "-01", monthEnd(day)] : [monday(day), addDays(monday(day), 6)];
const inRange = (h, day) => day >= h.start_day && (!h.end_day || day <= h.end_day);
/** Je návyk ten den na řadě? U několikrát týdně jde kterýkoli den. */
export function scheduled(h, day, ctx = NONE){
  if (!inRange(h, day)) return false;
  if (h.freq === "days") return (h.days || []).includes(weekday(day));
  if (h.freq === "school") return weekday(day) < 6 && !ctx.off(day);
  return true;
}
export const ended = (h, today) => !!h.end_day && h.end_day < today;
/** Kolik je potřeba zapsat, aby byl den splněný. */
export const goalOf = h => h.kind === "count" ? Math.max(1, Number(h.target) || 1) : 1;
const nOf = r => Number(r?.n) || 0;
export const isDone = (h, r) => h.kind !== "limit" && nOf(r) >= goalOf(h);
/** Den se nepočítá: nemoc nebo ručně vynechaný. Co člověk i tak splnil, platí. */
const neutral = (r, day, ctx) => !!r?.skip || ctx.sick(day);

/** Součet v období návyku (omezení za týden nebo měsíc). */
const sumIn = (h, recs, from, to) => { let n = 0; for (const [d, r] of recs) if (d >= from && d <= to && inRange(h, d)) n += nOf(r); return n; };

/**
 * Stav jednoho dne: done = splněno (u omezení dodrženo), miss = nesplněno (překročeno), skip = nepočítá se,
 * open = ještě se může splnit, off = návyk ten den není na řadě. recs = Map den → zápis.
 */
export function dayState(h, recs, day, today, ctx = NONE){
  const r = recs.get(day);
  if (!inRange(h, day) || day > today) return "off";
  if (h.kind === "limit"){
    if (neutral(r, day, ctx)) return "skip";
    if (!byPeriod(h)) return nOf(r) > h.target ? "miss" : "done";
    // Za týden nebo měsíc: špatný je jen den, kterým se limit překročil, a další po něm
    return nOf(r) > 0 && sumIn(h, recs, periodOf(h, day)[0], day) > h.target ? "miss" : "done";
  }
  if (isDone(h, r)) return "done";
  if (!scheduled(h, day, ctx)) return "off";
  if (neutral(r, day, ctx)) return "skip";
  if (day === today) return "open";
  // U několikrát týdně není jednotlivý vynechaný den chyba
  return byPeriod(h) ? "off" : "miss";
}

/** Den je skutečné datum (ne 31. 2.) */
const realDay = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !Number.isNaN(+at(s)) && at(s).toISOString().slice(0, 10) === s;
/**
 * Nové návyky z vlastní věty („návyk cvičit třikrát týdně“, uživatel 2. 1. 2027): co přečetla AI → sloupce tabulky habits.
 * kids = členové, kterým jde návyk vést (já a děti), self = já. Co nejde použít, dostane stejnou výchozí hodnotu jako ve formuláři.
 */
export function readNewHabits(raw, { today, self, kids }){
  const int = (n, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(n)) || 0));
  return (Array.isArray(raw) ? raw : []).slice(0, 10).flatMap(x => {
    const name = String(x.name || "").replace(/\s+/g, " ").trim().slice(0, 60).trim(), kid = kids.find(k => k.id === x.kid) || kids.find(k => k.id === self);
    if (!name || !kid) return [];
    // Množství bez čísla nejde měřit, zůstane obyčejné splnění
    const kind = x.kind === "limit" ? "limit" : x.kind === "count" && x.target >= 1 ? "count" : "done";
    const days = [...new Set((Array.isArray(x.days) ? x.days : []).map(Number).filter(d => Number.isInteger(d) && d >= 1 && d <= 7))].sort();
    let freq = ["days", "school", "week", "month"].includes(x.freq) ? x.freq : "day";
    // Omezení na nulu je Nedělat, počítá se po dnech
    if (kind === "limit" && (freq === "days" || freq === "school" || !(x.target >= 1))) freq = "day";
    if (freq === "days" && (!days.length || days.length === 7) || freq === "school" && kid.adult || freq === "week" && kind !== "limit" && x.times >= 7) freq = "day";
    const start = realDay(x.start) && x.start > today ? x.start : today;
    return [{
      child_id: kid.id, name, kind, freq, target: kind === "done" ? 1 : int(x.target, kind === "limit" ? 0 : 1, 100000), unit: kind === "count" ? String(x.unit || "").trim().slice(0, 20) : "",
      days: freq === "days" ? days : [], times: freq === "week" || freq === "month" ? int(x.times, 1, 31) : 1,
      start_day: start, end_day: realDay(x.end) && x.end >= start ? x.end : null,
      remind: (kind !== "limit" || !(x.target >= 1)) && /^([01]\d|2[0-3]):[0-5]\d$/.test(x.remind || "") ? x.remind : "", is_private: !!kid.adult,
    }];
  });
}

/**
 * Kratší první období (návyk začal uprostřed týdne nebo měsíce): {to, max} = do kdy trvá a kolik se v něm dá nejvýš splnit.
 * null = začátek období, nic se nezkracuje. Vlastní cíl (uživatel 2. 1. 2027) je v h.days[0], u week a month se sloupec days jinak nepoužívá.
 */
export function firstPeriod(h){
  if (!byPeriod(h)) return null;
  const [from, to] = periodOf(h, h.start_day);
  return from === h.start_day ? null : { to, max: Math.min(h.times, daysBetween(h.start_day, to) + 1) };
}

/**
 * Jedno období (týden, měsíc): done = splněných dní, need = kolik jich má být, state jako u dne.
 * Cíl je vždy celý, v prvním kratším období ten, který si člověk zvolil; víc než zbývajících dnů být nemůže.
 * Poměrně se zmenší jen o dny, které se nepočítají (nemoc, vynechané).
 */
export function periodState(h, recs, day, today, ctx = NONE){
  const [from, to] = periodOf(h, day), a = from > h.start_day ? from : h.start_day, b = h.end_day && h.end_day < to ? h.end_day : to;
  let avail = 0, done = 0, span = 0, left = 0;
  for (let d = from; d <= to; d = addDays(d, 1)){
    if (d < a || d > b) continue;
    span++;
    const ok = isDone(h, recs.get(d)), sk = neutral(recs.get(d), d, ctx);
    if (ok) done++;
    if (ok || !sk) avail++;
    if (!ok && !sk && d >= today) left++;
  }
  if (h.kind === "limit"){
    const n = sumIn(h, recs, a, b), max = Number(h.target) || 0;
    return { from, to, n, need: max, done: n, state: !avail ? "skip" : n > max ? "miss" : b < today ? "done" : "open" };
  }
  const goal = Math.min(span, from < h.start_day && Number(h.days?.[0]) || h.times), need = avail === span ? goal : Math.min(avail, Math.round(goal * avail / span));
  return { from, to, done, need, left, state: !need ? "skip" : done >= need ? "done" : b < today ? "miss" : "open" };
}

/**
 * Statistika od `from` do `to` (výchozí od začátku do dneška).
 * pct = úspěšnost v %, null = ještě není z čeho; done/total v jednotkách unit (day | week | month);
 * streak = současná řada, best = nejdelší. Dnešek a běžící týden se počítají, až když jsou splněné.
 */
export function stats(h, recs, today, ctx = NONE, from = "", to = ""){
  const a = from > h.start_day ? from : h.start_day, last = [to || today, today, h.end_day || today].sort()[0];
  const unit = h.freq === "week" ? "week" : h.freq === "month" ? "month" : "day";
  let done = 0, total = 0, got = 0, want = 0, streak = 0, best = 0, skipped = 0;
  const add = st => {
    if (st === "done"){ done++; total++; streak++; if (streak > best) best = streak; }
    else if (st === "miss"){ total++; streak = 0; }
    else if (st === "skip") skipped++;
  };
  if (unit === "day") for (let d = a; d <= last; d = addDays(d, 1)){
    const st = dayState(h, recs, d, today, ctx);
    // Splněný den mimo rozvrh výsledek nemění
    if (st === "done" && h.kind !== "limit" && !scheduled(h, d, ctx)) continue;
    // Dnešní omezení je dodržené až po půlnoci
    if (h.kind === "limit" && d === today && st === "done") continue;
    add(st);
  } else for (let d = a; d <= last; d = addDays(periodOf(h, d)[1], 1)){
    const p = periodState(h, recs, d, today, ctx);
    if (p.state !== "open" && p.state !== "skip" && h.kind !== "limit"){ got += Math.min(p.done, p.need); want += p.need; }
    add(p.state);
  }
  // U několikrát týdně se počítá i rozdělaný týden: 2 ze 3 je lepší než nic
  const pct = want ? Math.floor(got / want * 100) : total ? Math.floor(done / total * 100) : null;
  return { pct, done, total, streak, best, skipped, unit };
}
/** Úspěšnost po měsících roku: 12 čísel, null = nic k počítání. */
export function yearMonths(h, recs, year, today, ctx = NONE){
  return Array.from({ length: 12 }, (_, k) => {
    const from = year + "-" + String(k + 1).padStart(2, "0") + "-01", to = monthEnd(from);
    return from > today || to < h.start_day || h.end_day && from > h.end_day ? null : stats(h, recs, today, ctx, from, to).pct;
  });
}

/** Je návyk dnes na řadě a čeká na zápis? Omezení nečeká, zapisuje se jen porušení. */
export function waiting(h, recs, today, ctx = NONE){
  if (h.kind === "limit" || dayState(h, recs, today, today, ctx) !== "open") return false;
  return !byPeriod(h) || periodState(h, recs, today, today, ctx).state === "open";
}
/** Patří dnes mezi dnešní návyky (Dnes hotovo 2 z 5)? Splněný týden už do dneška nepatří, pokud není splněný právě dnes. */
export function isToday(h, recs, today, ctx = NONE){
  return h.kind !== "limit" && (isDone(h, recs.get(today)) && inRange(h, today) || waiting(h, recs, today, ctx));
}
/** Nedělat: běží a dnešek zatím není porušený ani vynechaný, takže má smysl se večer zeptat. */
export const holds = (h, recs, today, ctx = NONE) => isAvoid(h) && dayState(h, recs, today, today, ctx) === "done";
/** Co zapsat po klepnutí na tlačítko: splnit i porušeno přepíná, množství a omezení přičte jednu. */
export const tapped = (h, r) => h.kind === "done" ? { n: isDone(h, r) ? 0 : 1, skip: false } : isAvoid(h) ? { n: nOf(r) ? 0 : 1, skip: false } : { n: nOf(r) + 1, skip: false };

// ---------- odměna do Kapesného ----------
export const rewardKey = (h, from) => "habit:" + h.id + ":" + from;
/** Je období splněné celé? U denních návyků týden, ve kterém nechyběl jediný den. */
export function periodWon(h, recs, day, today, ctx = NONE){
  if (byPeriod(h)) return periodState(h, recs, day, today, ctx).state === "done";
  const [from, to] = periodOf(h, day);
  let n = 0;
  for (let d = from; d <= to; d = addDays(d, 1)){
    if (!scheduled(h, d, ctx)) continue;
    if (d > today) return false;
    const st = dayState(h, recs, d, today, ctx);
    if (st === "miss" || st === "open" || h.kind === "limit" && d === today) return false;
    if (st === "done") n++;
  }
  return n > 0;
}
/**
 * Odměny za posledních pět období: add = začátky nově splněných, drop = už zapsané, které po opravě neplatí.
 * Co je v h.paid, se znovu nezapíše, ani když rodič odměnu v Kapesném smaže.
 */
export function rewards(h, recs, today, ctx = NONE){
  const out = { add: [], drop: [] };
  if (!(Number(h.reward) > 0)) return out;
  const since = h.reward_from || h.start_day;
  let d = today;
  for (let k = 0; k < 5; k++){
    const [from, to] = periodOf(h, d), had = (h.paid || []).includes(from), won = to >= since && periodWon(h, recs, d, today, ctx);
    if (won && !had) out.add.push(from);
    if (!won && had && to >= since) out.drop.push(from);
    d = addDays(from, -1);
  }
  return out;
}
