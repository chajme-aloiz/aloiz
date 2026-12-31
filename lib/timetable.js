// Modul Rozvrh (27. 12. 2026, od tarifu Pohodinda): čistá pravidla bez databáze a bez textů (ty mají klíče tt.*).
// Sdílí je aplikace (lib/aloiz-app.js) i server (lib/timetable-server.ts).
//
// Rozvrh jednoho dítěte (tabulka timetables, supabase/rozvrh.sql):
//   hours   = zvonění [{n: "1", from: "08:00", to: "08:45"}]
//   lessons = stálý rozvrh [{d: 1–5, n, s: předmět, a: zkratka přesně podle školy (když je známá), t: učitel, w: 0 každý týden | 1 lichý | 2 sudý}]
//   Učebna se záměrně nečte ani neukazuje: každá škola ji píše jinak (uživatel 28. 12.). Starší uložené rozvrhy ji ještě mohou mít v r.
//   days    = skutečné dny ze školního systému {"2027-01-04": {l: [{n, from, to, s, r, t, c, i}], o: "název volna"}}
//             c: "" běžná hodina, "x" odpadá, "c" změna (suplování, akce), i = vysvětlení od školy
//   bring   = co s sebou podle předmětu {"tělocvik": "cvičební úbor"}
//   work    = písemky a domácí úkoly ze školy, notes = totéž zapsané rodičem: [{id, k: "test" | "hw", d: den, s: předmět, a: zkratka, n: číslo hodiny, x: text}]

const plus = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
/** Den v týdnu: 1 = pondělí … 7 = neděle */
export const weekDay = d => ((new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7) + 1;
export const mondayOf = d => plus(d, 1 - weekDay(d));
/** Číslo týdne podle ISO (jako v českých kalendářích), podle něj je týden lichý, nebo sudý */
export function weekNo(d){
  const thu = plus(d, 4 - weekDay(d));
  return Math.floor((Date.parse(thu) - Date.parse(thu.slice(0, 4) + "-01-01")) / 604800000) + 1;
}
/** 1 = lichý, 2 = sudý */
export const weekKind = d => (weekNo(d) % 2 ? 1 : 2);

/** „8:00“ → „08:00“, nesmysl → "" */
export function hm(x){
  const m = /^\s*(\d{1,2})[:.](\d{2})/.exec(String(x ?? ""));
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? m[1].padStart(2, "0") + ":" + m[2] : "";
}
/** Obvyklé zvonění, když na fotce časy nejsou nebo se rozvrh zadává ručně */
export const DEF_HOURS = [["0", "07:00", "07:45"], ["1", "08:00", "08:45"], ["2", "08:55", "09:40"], ["3", "10:00", "10:45"], ["4", "10:55", "11:40"], ["5", "11:50", "12:35"],
  ["6", "12:45", "13:30"], ["7", "13:40", "14:25"], ["8", "14:35", "15:20"], ["9", "15:30", "16:15"], ["10", "16:25", "17:10"]].map(([n, from, to]) => ({ n, from, to }));

const text = (x, n) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);
export const subjectKey = s => text(s, 80).toLocaleLowerCase("cs");
const num = n => { const x = parseFloat(n); return Number.isFinite(x) ? x : 99; };

/** Zvonění a hodiny z formuláře, z AI nebo ze školy: jen platné hodnoty, seřazené, bez hodin bez předmětu. */
/** Předměty skupin v jedné hodině: „ESP / OK“ → ["ESP", "OK"]; jediný předmět → [] */
export function ttParts(s){
  const p = [...new Set(String(s || "").split(/\s+\/\s+/).map(x => x.trim()).filter(Boolean))];
  return p.length > 1 ? p : [];
}
/** Vybere z dvojice předmět dítěte; pick = "" vrátí všechny. Původní dvojice zůstane v o, oa. */
export function ttPick(cell, pick){
  const o = cell.o || cell.s, oa = cell.o ? cell.oa || "" : cell.a || "", parts = ttParts(o), i = parts.indexOf(pick);
  if (i < 0) return { s: o, a: oa, t: cell.t || "" };
  const ab = oa.split("/");
  return { s: pick, a: ab.length === parts.length ? ab[i].trim() : "", t: cell.t || "", o, oa };
}
export function cleanTable(hours, lessons){
  const hs = new Map();
  for (const h of Array.isArray(hours) ? hours : []){
    const n = text(h?.n, 3); if (!/^\d{1,2}$/.test(n) || hs.size >= 16) continue;
    const def = DEF_HOURS.find(x => x.n === String(Number(n)));
    const from = hm(h.from) || def?.from || "", to = hm(h.to) || def?.to || "";
    if (from && to && from < to) hs.set(String(Number(n)), { n: String(Number(n)), from, to });
  }
  const seen = new Set(), ls = [];
  for (const l of Array.isArray(lessons) ? lessons : []){
    const d = Number(l?.d), n = /^\d{1,2}$/.test(text(l?.n, 3)) ? String(Number(l.n)) : "", s = text(l?.s, 80), w = [1, 2].includes(Number(l?.w)) ? Number(l.w) : 0;
    if (!(d >= 1 && d <= 5) || !n || !s) continue;
    if (!hs.has(n)){ const def = DEF_HOURS.find(x => x.n === n); if (!def) continue; hs.set(n, { ...def }); }
    // V jednu hodinu buď jeden předmět každý týden, nebo jeden lichý a jeden sudý
    const at = d + "|" + n;
    if (seen.has(at + "|0") || seen.has(at + "|" + w) || (w === 0 && (seen.has(at + "|1") || seen.has(at + "|2")))) continue;
    seen.add(at + "|" + w);
    const a = text(l.a, 12), o = text(l.o, 80), oa = text(l.oa, 12);
    // o, oa = původní dvojice předmětů, ze které rodič vybral ten svůj (aby šel výběr změnit)
    ls.push({ d, n, s, ...(a && { a }), ...(ttParts(o).includes(s) && { o, ...(oa && { oa }) }), t: text(l.t, 60), w });
  }
  return { hours: [...hs.values()].sort((a, b) => num(a.n) - num(b.n)), lessons: ls.sort((a, b) => a.d - b.d || num(a.n) - num(b.n) || a.w - b.w) };
}
export function cleanBring(bring){
  const out = {};
  for (const [k, v] of Object.entries(bring && typeof bring === "object" ? bring : {}).slice(0, 60)){ const key = subjectKey(k), what = text(v, 120); if (key && what) out[key] = what; }
  return out;
}

const sortDay = l => [...l].sort((a, b) => (a.from || "99").localeCompare(b.from || "99") || num(a.n) - num(b.n));
/** Den podle stálého rozvrhu (bez změn ze školy) */
export function planDay(tt, date){
  const d = weekDay(date), w = weekKind(date), hours = new Map((tt.hours || []).map(h => [h.n, h]));
  return sortDay((tt.lessons || []).filter(l => l.d === d && (!l.w || l.w === w)).map(l => ({ n: l.n, from: hours.get(l.n)?.from || "", to: hours.get(l.n)?.to || "", s: l.s, a: l.a || "", t: l.t || "", c: "", i: "" })));
}
/** Začátek a konec vyučování; odpadlé hodiny se nepočítají */
function edges(l){
  const on = l.filter(x => x.c !== "x" && x.from && x.to);
  return { from: on.reduce((a, x) => (!a || x.from < a ? x.from : a), ""), to: on.reduce((a, x) => (x.to > a ? x.to : a), "") };
}
/**
 * Jeden den rozvrhu: {date, lessons, from, to, off, live}. Přednost má skutečný den ze školy, jinak stálý rozvrh.
 * off = název volna (free = prázdniny nebo svátek podle kalendáře; true = volno bez názvu), from je pak prázdné.
 */
export function ttDay(tt, date, free = ""){
  const real = tt.days?.[date];
  if (real) return { date, lessons: real.o ? [] : sortDay(real.l || []), off: real.o || "", live: true, ...edges(real.o ? [] : real.l || []) };
  if (free) return { date, lessons: [], off: free, live: false, from: "", to: "" };
  const lessons = planDay(tt, date);
  return { date, lessons, off: "", live: false, ...edges(lessons) };
}
const taught = day => day.lessons.filter(l => l.c !== "x" && l.from && l.to);
/**
 * Co dítě dělá v čase hm: k = free (nemá školu) | before | lesson | break | after.
 * cur = hodina právě teď, next = další hodina, call = kdy bude mít nejdřív volno (dvouhodinovka bez přestávky se bere vcelku).
 */
export function ttNow(day, hm){
  const on = taught(day), cur = on.find(l => l.from <= hm && hm < l.to) || null, next = on.find(l => l.from > hm) || null;
  if (!on.length) return { k: "free", cur: null, next: null, call: "" };
  let call = cur?.to || "";
  if (cur) for (const l of on) if (l.from <= call && l.to > call) call = l.to;
  return { k: cur ? "lesson" : !next ? "after" : next === on[0] ? "before" : "break", cur, next, call };
}
/**
 * O které hodiny dítě přijde, když je pryč od from do to ("" = od rána, do konce dne).
 * hit = zasažené hodiny, all = všechny hodiny dne.
 */
export function ttHit(day, from, to){
  const all = taught(day), hit = all.filter(l => (!to || l.from < to) && (!from || from < l.to));
  return { all, hit };
}
/**
 * Volné hodiny mezi vyučováním (prázdné políčko v rozvrhu): [{n, from, to, s: "", a: "", g: true, q}], před první a po poslední hodině ne.
 * Když zvonění té hodiny neznáme, pozná se podle vynechaného čísla; časy jsou pak jen přibližné (q = neukazovat).
 */
export function ttGaps(lessons, hours = []){
  const l = sortDay(lessons.filter(x => x.from && x.to)), out = [], mins = x => Number(x.slice(0, 2)) * 60 + Number(x.slice(3));
  const clock = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(Math.round(m % 60)).padStart(2, "0");
  const bell = [...hours].filter(h => h.from && h.to).sort((a, b) => a.from.localeCompare(b.from));
  const add = (n, from, to, q) => out.push({ n: String(n), from, to, s: "", a: "", t: "", c: "", i: "", g: true, q });
  let end = l[0]?.to || "", n = Number(l[0]?.n);
  for (const x of l.slice(1)){
    const free = x.from > end ? mins(x.from) - mins(end) : 0, was = out.length;
    if (free){
      let at = end;
      for (const h of bell) if (h.from >= at && h.to <= x.from){ add(h.n, h.from, h.to, false); at = h.to; }
      const miss = Number(x.n) - n - 1;
      if (out.length === was && miss > 0 && free >= miss * 40) for (let k = 0; k < miss; k++) add(n + 1 + k, clock(mins(end) + Math.floor(free / miss * k)), clock(mins(end) + Math.floor(free / miss * (k + 1))), true);
    }
    if (x.to >= end){ end = x.to; n = Number(x.n); }
  }
  return out;
}
/** Hodiny dne i s volnými, podle času */
export const withGaps = (lessons, hours) => sortDay([...lessons, ...ttGaps(lessons, hours)]);
// Školní zkratky; ostatní předměty jsou z iniciál nebo prvních tří písmen
const ABBR = [[/^(čes|slovensk).*(jaz|lit)|^češtin|^slovenčin/, x => (x[0] === "s" ? "SJ" : "ČJ")], [/^angl/, "AJ"], [/^něm|^nem(ec|čin)/, "NJ"], [/^franc/, "FJ"], [/^špan/, "ŠJ"], [/^rus(k|ký)|^ruš/, "RJ"],
  [/^mat/, "M"], [/^fyzi/, "F"], [/^chem/, "Ch"], [/^zeměp/, "Z"], [/^děj|^dejep/, "D"], [/^přírodop/, "Př"], [/^přírodov/, "Přv"], [/^vlastiv/, "Vl"], [/^prvouk/, "Prv"], [/^geogr/, "G"], [/^biol/, "Bi"]];
/** Zkratka předmětu do čtverečku: „Český jazyk“ → ČJ, „Tělesná výchova“ → TV, „Španělština / Němčina“ → ŠJ/NJ */
export function subjectAbbr(s){
  return String(s || "").split(/\s*\/\s*/).filter(Boolean).slice(0, 2).map(x => {
    // Jen latinka: u ostatních písem by zkrácení rozbilo písmena, ořízne je až obrazovka
    if (x.length <= 4 || !/^[\p{Script=Latin}\d\s.,()&’'-]+$/u.test(x)) return x;
    const k = x.toLocaleLowerCase("cs"), hit = ABBR.find(([re]) => re.test(k));
    if (hit) return typeof hit[1] === "string" ? hit[1] : hit[1](k);
    const words = x.split(/[\s-]+/).filter(w => w.length > 2 && !/^(and|und|the|des|les|del|della|per|para)$/i.test(w));
    return words.length > 1 ? words.slice(0, 3).map(w => w[0].toLocaleUpperCase("cs")).join("") : x.slice(0, 3);
  }).join("/");
}
/** Zkratka jedné nebo víc souběžných hodin: podle školy, jinak odvozená z názvu */
const joinAbbr = list => list.some(x => x.a) ? [...new Set(list.map(x => x.a || subjectAbbr(x.s)))].join("/") : "";
/**
 * Hodiny dne vedle sebe na proužku: {cells: [{x, w, from, to, s, a, g: volná hodina, q}], total, at(hm)}. Hodiny jsou stejně široké, přestávka úzká,
 * delší díra (oběd) širší. at = kde na proužku čas leží, mimo vyučování na kraji. Souběžné hodiny (skupiny) jsou v jednom čtverečku.
 */
export function ttStrip(all){
  const W = 12, min = x => Number(x.slice(0, 2)) * 60 + Number(x.slice(3)), cells = [];
  let x = 0;
  for (const l of all){
    const last = cells[cells.length - 1];
    if (last && l.from < last.to){ if (!last.s.split(" / ").includes(l.s)) { last.a += "/" + (l.a || subjectAbbr(l.s)); last.s += " / " + l.s; } if (l.to > last.to) last.to = l.to; continue; }
    if (last){ const gap = min(l.from) - min(last.to); x += gap > 25 ? Math.min(W, gap / 45 * W) : 1; }
    cells.push({ x, w: W, from: l.from, to: l.to, s: l.s, a: l.a || subjectAbbr(l.s), g: !!l.g, q: !!l.q }); x += W;
  }
  const at = hm => {
    let px = 0, pt = "";
    for (const c of cells){
      if (hm <= c.from) return pt ? px + (c.x - px) * Math.max(0, min(hm) - min(pt)) / Math.max(1, min(c.from) - min(pt)) : c.x;
      if (hm <= c.to) return c.x + W * (min(hm) - min(c.from)) / Math.max(1, min(c.to) - min(c.from));
      px = c.x + W; pt = c.to;
    }
    return x;
  };
  return { cells, total: x, at };
}
/** Nejbližší den s vyučováním od daného dne (včetně), nejdál za 10 týdnů kvůli letním prázdninám; jinak "" */
export function nextSchoolDay(tt, from, freeOn = () => ""){
  for (let k = 0; k < 70; k++){ const d = plus(from, k); if (ttDay(tt, d, freeOn(d)).from) return d; }
  return "";
}
/** Co s sebou v daný den: [{s, what}], každý předmět jednou, odpadlé hodiny ne */
export function bringOn(tt, day){
  const out = [], seen = new Set();
  for (const l of day.lessons){
    const k = subjectKey(l.s), what = l.c === "x" ? "" : tt.bring?.[k];
    if (what && !seen.has(k)){ seen.add(k); out.push({ s: l.s, what }); }
  }
  return out;
}
/** Předměty rozvrhu bez opakování, podle abecedy */
export function subjectsOf(tt){
  const by = new Map();
  for (const l of [...(tt.lessons || []), ...Object.values(tt.days || {}).flatMap(d => d.l || []).filter(l => !l.c)]) if (l.s && !by.has(subjectKey(l.s))) by.set(subjectKey(l.s), l.s);
  return [...by.values()].sort((a, b) => a.localeCompare(b, "cs"));
}
/** Předmět, ke kterému se obvykle něco nosí: "swim" | "gym" | "art" | "" (česky, slovensky, anglicky, ukrajinsky) */
export function bringGuess(subject){
  const s = subjectKey(subject).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/^(plavan|plavan|swim|плаван)/.test(s)) return "swim";
  if (/^(tv|tev|telocvik|telesna|physical education|pe|gym)\b/.test(s) || /^(telesn|фізкульт|фізичн\S* культ)/.test(s) || /^(фізра|фіз-ра)$/.test(s)) return "gym";
  if (/^(vv|vyv|vytvarn|art)\b/.test(s) || /^(vytvarn|малюван|образотв)/.test(s)) return "art";
  return "";
}
/**
 * Stálý rozvrh odvozený ze skutečných dnů (Škola OnLine, EduPage): co je v obou typech týdne stejné, platí každý týden.
 * Den v týdnu, o kterém se nic nestáhlo (prázdniny), zůstane podle old. Suplování a akce se do stálého rozvrhu neberou.
 */
export function tableFromDays(days, old = {}){
  const hours = new Map((old.hours || []).map(h => [h.n, h])), got = new Map();
  for (const [date, day] of Object.entries(days).sort()){
    const d = weekDay(date), l = (day.l || []).filter(x => x.n && x.s && x.c !== "c");
    if (day.o || d > 5 || !l.length) continue;
    // Pozdější týden stejného typu přepíše dřívější
    got.set(d + "|" + weekKind(date), l);
    for (const x of l) if (x.from && x.to) hours.set(x.n, { n: x.n, from: x.from, to: x.to });
  }
  const lessons = [];
  for (let d = 1; d <= 5; d++){
    const was = (old.lessons || []).filter(l => l.d === d);
    let odd = got.get(d + "|1"), even = got.get(d + "|2");
    if (!odd && !even){ lessons.push(...was); continue; }
    const row = (l, w) => ({ d, n: l.n, s: l.s, a: l.a, t: l.t, w });
    // Známe jen jeden typ týdne: druhý zůstane podle dřívějška, a když se dřív nelišil, platí stažený každý týden
    if (!odd || !even){
      const w = odd ? 2 : 1;
      if (!was.some(l => l.w)){ lessons.push(...(odd || even).map(l => row(l, 0))); continue; }
      const rest = was.filter(l => !l.w || l.w === w);
      if (odd) even = rest; else odd = rest;
    }
    const same = (a, b) => a.n === b.n && subjectKey(a.s) === subjectKey(b.s);
    for (const l of odd) lessons.push(row(l, even.some(x => same(x, l)) ? 0 : 1));
    for (const l of even) if (!odd.some(x => same(x, l))) lessons.push(row(l, 2));
  }
  return cleanTable([...hours.values()], lessons);
}
/** Změnil se začátek nebo konec dne, který už jsme znali? Vrací {was, now} ve tvaru „08:00–12:35“ ("" = bez vyučování), nebo null. */
export function dayShift(before, after, date){
  if (!before?.[date] || !after?.[date]) return null;
  const span = x => { const d = ttDay({ days: x }, date); return d.from ? d.from + "–" + d.to : ""; };
  const was = span(before), now = span(after);
  return was === now ? null : { was, now };
}

/**
 * Dvouhodinovku zapsanou jako jednu dlouhou hodinu (EduPage, sloučené políčko) rozdělí na jednotlivé hodiny podle zvonění,
 * které je známé z ostatních dnů nebo z dřívějška. Když zvonění další hodiny známé není, nechá ji být.
 */
export function splitDoubles(days, hours = []){
  const bell = new Map(), mins = x => Number(x.slice(0, 2)) * 60 + Number(x.slice(3)), long = x => mins(x.to) - mins(x.from);
  for (const x of [...Object.values(days).flatMap(d => d.l || []), ...hours]) if (x.n && x.from && x.to && (!bell.has(x.n) || long(x) < long(bell.get(x.n)))) bell.set(x.n, { n: x.n, from: x.from, to: x.to });
  const split = l => {
    const rest = l.from && l.to ? [...bell.values()].filter(b => b.from > l.from && b.to <= l.to && b.n !== l.n).sort((a, b) => a.from.localeCompare(b.from)) : [];
    if (!rest.length) return [l];
    // Konec první hodiny: ze zvonění, a když i to známe jen jako dvouhodinovku, podle délky té další
    const own = bell.get(l.n), end = mins(l.from) + long(rest[0]);
    const to = own && own.from === l.from && own.to <= rest[0].from ? own.to : String(Math.floor(end / 60)).padStart(2, "0") + ":" + String(end % 60).padStart(2, "0");
    return to > rest[0].from ? [l] : [{ ...l, to }, ...rest.map(b => ({ ...l, ...b }))];
  };
  return Object.fromEntries(Object.entries(days).map(([date, d]) => [date, { ...d, l: (d.l || []).flatMap(split) }]));
}
/** Řádky od AI „den|od|do|zkratka|předmět|učitel|týden“ na políčka pro readCells */
export const readRows = rows => (Array.isArray(rows) ? rows : []).map(x => { const [d, n, to, a, s, t = "", w = "0"] = String(x).split("|").map(y => y.trim());
  return { d: parseInt(d, 10), n, to, a, s, t, w: parseInt(w, 10) || 0 }; });
/** „Tělesná výchova (skupina 1)“ → „Tělesná výchova“ */
const noGroup = s => text(s, 80).replace(/\s*[([]?\s*(skupina|skup\.|sk\.|group|gruppe|grupa)\s*\d+\s*[)\]]?/gi, "").trim() || text(s, 80);
/**
 * Hodiny přečtené z fotky: políčko přes víc hodin (to = poslední hodina) rozepíše a skupiny v jedné hodině spojí.
 * Stejný předmět je jednou, různé předměty jsou vedle sebe („Informatika / Pracovní činnosti“), rodič nechá ten svůj.
 */
export function readCells(lessons){
  const at = new Map();
  for (const l of Array.isArray(lessons) ? lessons : []){
    const a = parseInt(l?.n, 10), b = parseInt(l?.to, 10), s = noGroup(l?.s);
    if (!Number.isFinite(a) || !s) continue;
    for (let n = a; n <= (b > a && b - a < 6 ? b : a); n++){
      const w = [1, 2].includes(Number(l.w)) ? Number(l.w) : 0, k = [l.d, n, w].join("|");
      at.set(k, [...(at.get(k) || []), { d: l.d, n: String(n), s, a: l.a ? noGroup(l.a) : "", t: text(l.t, 60), w }]);
    }
  }
  // Učitel zůstane, jen když je pro všechny skupiny stejný
  const one = (list, f) => list.every(x => x[f] === list[0][f]) ? list[0][f] : "";
  return [...at.values()].map(list => ({ ...list[0], s: [...new Map(list.map(x => [subjectKey(x.s), x.s])).values()].join(" / ").slice(0, 80), a: joinAbbr(list), t: one(list, "t") }));
}
/** Které řádky obrázku nechat: dlouhé jednobarevné pruhy (prázdno kolem rozvrhu na snímku obrazovky) se zkrátí na keep řádků. data = RGBA */
export function busyRows(data, w, h, keep = 24){
  const flat = y => { const at = y * w * 4;
    for (let c = 0; c < 3; c++){ let lo = 255, hi = 0; for (let x = 0; x < w; x++){ const v = data[at + x * 4 + c]; if (v < lo) lo = v; if (v > hi) hi = v; } if (hi - lo > 24) return false; }
    return true; };
  const parts = []; let run = 0;
  for (let y = 0; y < h; y++){
    run = flat(y) ? run + 1 : 0;
    if (run > keep) continue;
    const last = parts[parts.length - 1];
    if (last && last.y + last.h === y) last.h++; else parts.push({ y, h: 1 });
  }
  return parts;
}
/**
 * Spojená políčka podle čar tabulky (snímek obrazovky, dny v řádcích): kde mezi dvěma hodinami v řádku dne chybí svislá čára.
 * Vrací { cols: počet hodin, gaps: [[den 1–5, pořadí levé hodiny od 0, 1 = čára chybí celá, 0 = jen část výšky]],
 * ink: pro každý den řetězec 1/0, ve kterém sloupci je něco napsané }, nebo null, když čáry nejsou jasné (fotka).
 */
export function gridGaps(data, w, h){
  const L = new Uint8Array(w * h);
  for (let i = 0; i < L.length; i++) L[i] = (data[i * 4] * 3 + data[i * 4 + 1] * 6 + data[i * 4 + 2]) / 10;
  // Bod tenké čáry: obě strany kousek vedle jsou znatelně světlejší (v tmavém vzhledu tmavší)
  const thin = (i, step) => { const a = L[i - 3 * step] - L[i], b = L[i + 3 * step] - L[i]; return Math.min(a, b) > 16 || Math.max(a, b) < -16; };
  const join = list => list.reduce((out, p) => { const g = out[out.length - 1]; if (g && p - g[1] <= 4) g[1] = p; else out.push([p, p]); return out; }, []).map(([a, b]) => Math.round((a + b) / 2));
  const lines = [];
  for (let y = 3; y < h - 3; y++){ let n = 0; for (let x = 0; x < w; x++) if (thin(y * w + x, w)) n++; if (n > w * .6) lines.push(y); }
  const ys = join(lines).slice(-6), high = ys.slice(1).map((y, i) => y - ys[i]);
  if (ys.length < 6 || Math.max(...high) > Math.min(...high) * 1.4 || high[0] < 20) return null;
  // Jaký díl výšky dne zabírá nejdelší souvislý kus svislé čáry v místě x (písmena předmětu uprostřed bloku jsou krátká, tak se nepletou)
  const part = (x, d) => { let run = 0, best = 0, miss = 0; const from = ys[d] + 4, to = ys[d + 1] - 3;
    for (let y = from; y < to; y++){ if ([-1, 0, 1].some(k => thin(y * w + x + k, 1))){ run += miss + 1; miss = 0; if (run > best) best = run; } else if (++miss > 3){ run = 0; miss = 0; } }
    return best / (to - from); };
  const cols = [];
  for (let x = 4; x < w - 4; x++) if ([0, 1, 2, 3, 4].filter(d => part(x, d) > .85).length >= 3) cols.push(x);
  const xs = join(cols), gaps = [];
  // Hodiny jsou stejně široké; když ne, některá čára se nenašla (malý obrázek)
  const wide = xs.slice(2).map((x, i) => x - xs[i + 1]);
  if (xs.length < 5 || Math.max(...wide) > Math.min(...wide) * 1.4) return null;
  for (let d = 0; d < 5; d++) for (let c = 2; c < xs.length - 1; c++){ const p = part(xs[c], d); if (p < .85) gaps.push([d + 1, c - 2, p < .3 ? 1 : 0]); }
  // Písmo v políčku: řádky, kde se jas uvnitř políčka hodně mění
  const inked = (c, d) => { let n = 0; for (let y = ys[d] + 5; y < ys[d + 1] - 4; y++){ let lo = 255, hi = 0; for (let x = xs[c] + 5; x < xs[c + 1] - 4; x++){ const v = L[y * w + x]; if (v < lo) lo = v; if (v > hi) hi = v; } if (hi - lo > 90) n++; } return n >= 4 ? 1 : 0; };
  return { cols: xs.length - 2, gaps, ink: [0, 1, 2, 3, 4].map(d => xs.slice(1, -1).map((_, c) => inked(c + 1, d)).join("")) };
}
/**
 * Předmět, který AI zapsala jen do jedné hodiny spojeného políčka, rozšíří i do druhé (grid z gridGaps). Políčka = před readCells.
 * Který sloupec je která hodina, se pozná podle toho, kde na obrázku něco je a kde AI něco zapsala; seznam hodin od AI bývá neúplný.
 */
export function fillGaps(cells, grid){
  if (!grid) return cells;
  const out = cells.filter(c => text(c.s, 80) && Number.isFinite(parseInt(c.n, 10))).map(c => { const n = parseInt(c.n, 10), to = parseInt(c.to, 10); return { ...c, n, to: to > n && to - n < 6 ? to : n }; });
  const at = (d, n) => out.filter(c => c.d === d && c.n <= n && c.to >= n), wide = new Set(grid.gaps.flatMap(([d, i]) => [d + "|" + i, d + "|" + (i + 1)]));
  // Spojená políčka se do shody nepočítají, právě v nich se AI plete
  const match = first => { let same = 0, all = 0; for (let d = 1; d <= 5; d++) for (let i = 0; i < grid.cols; i++) if (!wide.has(d + "|" + i)){ all++; if ((grid.ink[d - 1]?.[i] === "1") === at(d, first + i).length > 0) same++; } return all ? same / all : 0; };
  const [best, next] = [0, 1, 2].map(first => ({ first, ok: match(first) })).sort((a, b) => b.ok - a.ok);
  if (best.ok < .8 || best.ok === next.ok) return cells;
  // Zleva i zprava, ať se rozšíří i políčko přes tři hodiny
  for (const [d, i, full] of [...grid.gaps, ...[...grid.gaps].reverse()]){
    const a = best.first + i, b = a + 1, left = at(d, a), right = at(d, b), only = (x, y) => x.filter(c => !y.some(o => subjectKey(o.s) === subjectKey(c.s)));
    const l = only(left, right), r = only(right, left);
    // Čára chybí celá: druhá hodina je stejná. Chybí jen v části výšky: rozšíří se skupina, která je zapsaná jen na jedné straně
    if (full ? !right.length : left.length && right.length && !r.length) for (const c of l) c.to = Math.max(c.to, b);
    else if (full ? !left.length : left.length && right.length && !l.length) for (const c of r) c.n = Math.min(c.n, a);
  }
  return out;
}

// ---------- písemky a domácí úkoly (uživatel 30. 12.) ----------
const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + "T12:00:00Z"));
/** Uklidí seznam: jen platné, každé id jednou, starší než měsíc pryč, podle dne */
export function cleanWork(list, today){
  const by = new Map(), from = plus(today, -31);
  for (const w of Array.isArray(list) ? list : []){
    const d = text(w?.d, 10), id = text(w?.id, 80), s = text(w?.s, 80), x = text(w?.x, 300);
    if (!id || !isDay(d) || d < from || (!s && !x)) continue;
    const a = text(w.a, 12), n = /^\d{1,2}$/.test(text(w.n, 3)) ? String(Number(w.n)) : "";
    by.set(id, { id, k: w.k === "test" ? "test" : "hw", d, s, ...(a && { a }), ...(n && { n }), x });
  }
  return [...by.values()].sort((a, b) => a.d.localeCompare(b.d)).slice(0, 150);
}
/** Všechno na daný den; hand = zapsal rodič, takže jde upravit a smazat */
export const workOn = (tt, date) => [...(tt?.work || []), ...(tt?.notes || []).map(w => ({ ...w, hand: true }))].filter(w => w.d === date);
/** Je to tenhle předmět? Podle názvu i zkratky („M“, „Čj“ i „Český jazyk“) */
export const isSubject = (l, s) => { const k = subjectKey(s); return !!k && (k === subjectKey(l.s) || (!!l.a && k === subjectKey(l.a)) || k === subjectKey(subjectAbbr(l.s))); };
/** Nejbližší den od from (včetně), kdy má dítě daný předmět; "" = v příštích deseti týdnech nemá */
export function nextLesson(tt, s, from, freeOn = () => ""){
  for (let k = 0; k < 70; k++){ const d = plus(from, k); if (ttDay(tt, d, freeOn(d)).lessons.some(l => l.c !== "x" && isSubject(l, s))) return d; }
  return "";
}
/**
 * Písemky a úkoly přečtené ze zprávy rozdělí mezi rozvrhy dětí. found = [{kid, k, d, s, x}], tts = [{id: dítě, tt, freeOn}].
 * put = [{id, notes}] rozvrhy s novým seznamem, n = kolik se zapsalo (i co už tam bylo), day a kid prvního zápisu,
 * ask = nejde poznat dítě nebo den. Bez dne platí nejbližší hodina předmětu; bez dítěte to jediné, které předmět má.
 */
export function shareWork(found, tts, today, newId){
  const lists = new Map(tts.map(x => [x.id, x.tt.notes || []])), changed = new Set(), ask = [];
  let n = 0, first = null;
  for (const w of found){
    const has = x => subjectsOf(x.tt).some(s => isSubject({ s }, w.s)) || (x.tt.lessons || []).some(l => isSubject(l, w.s));
    const able = w.s ? tts.filter(has) : [], to = tts.find(x => x.id === w.kid) || (tts.length === 1 ? tts[0] : able.length === 1 ? able[0] : null);
    if (!to){ ask.push(w); continue; }
    const all = [...(to.tt.lessons || []), ...Object.values(to.tt.days || {}).flatMap(d => d.l || [])], hit = all.find(l => isSubject(l, w.s)), s = hit ? hit.s : w.s;
    const d = isDay(w.d) ? w.d : s ? nextLesson(to.tt, s, plus(today, 1), to.freeOn) : "";
    if (!d || d < today || (!s && !w.x)){ ask.push({ ...w, kid: to.id }); continue; }
    n++; first ||= { kid: to.id, day: d };
    const same = o => o.k === w.k && o.d === d && subjectKey(o.s) === subjectKey(s), list = lists.get(to.id);
    const mine = list.find(same);
    if (!mine && (to.tt.work || []).some(same)) continue; // už ji poslala škola
    if (mine){ if (!w.x || mine.x.includes(w.x)) continue; lists.set(to.id, list.map(o => o === mine ? { ...o, x: [o.x, w.x].filter(Boolean).join("; ").slice(0, 300) } : o)); }
    else lists.set(to.id, [...list, { id: newId(), k: w.k, d, s, a: hit?.a || "", n: "", x: w.x }]);
    changed.add(to.id);
  }
  return { put: [...changed].map(id => ({ id, notes: cleanWork(lists.get(id), today) })), n, ask, ...(first || { kid: "", day: "" }) };
}
/** Ke které hodině co patří: at = [[…], …] podle pořadí hodin, rest = předmět ten den v rozvrhu není */
export function placeWork(items, lessons){
  const at = lessons.map(() => []), rest = [], on = lessons.map((l, i) => [l, i]).filter(([l]) => l.c !== "x" && !l.q);
  const same = (w, l) => [w.s, w.a].filter(Boolean).map(subjectKey).some(k => k === subjectKey(l.s) || (l.a && k === subjectKey(l.a)));
  for (const w of items){
    const hit = w.s || w.a ? on.filter(([l]) => same(w, l)) : on.filter(([l]) => w.n && l.n === w.n), to = hit.find(([l]) => l.n === w.n) || hit[0];
    to ? at[to[1]].push(w) : rest.push(w);
  }
  return { at, rest };
}
