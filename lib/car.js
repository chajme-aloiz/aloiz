// Modul Auto (od tarifu Zlatá klasika): výpočty nad autem a jeho servisní knihou (tabulky cars a car_log, supabase/auto.sql).
// Sdílí je aplikace (lib/aloiz-app.js) i server (lib/cars.ts). Bez textů, ty má každá strana svoje.

/** Druhy záznamů v servisní knize */
export const CAR_KINDS = ["servis", "oprava", "stk", "prezuti", "pneu", "pojisteni", "znamka", "tank", "km", "jine", "doklad"];
/** Kdy přezout: na zimní od poloviny října, na letní v polovině dubna (měsíc-den) */
export const SWAP_WINTER = "10-15", SWAP_SUMMER = "04-10";
/** Pneumatiky starší než tolik let je čas vyměnit (oranžová o rok dřív) */
export const TIRE_OLD = 6;
/** Hloubka vzorku v mm, pod kterou je čas na nové: zimní (zákon 4 mm), letní (doporučeno 3 mm) */
export const TIRE_MIN = { winter: 4, summer: 3 };
/** Za kolik dní po posledním stavu kilometrů připomenout fotku tachometru */
export const KM_EVERY = 30;
/** Nové auto bez kilometrů: o tachometr si řekne až po týdnu, ne hned po založení (uživatel 31. 12.) */
export const KM_FIRST = 7;
/** Odškrtnutý tachometr bez zapsaných kilometrů: za kolik dní ho připomenout znovu (uživatel 2. 1. 2027) */
export const KM_AGAIN = 7;
/** Kolik dní předem připomenout STK, povinné ručení a dálniční známku */
export const WARN = { stk: 30, ins: 30, vig: 14 };
/** Upozornění u úkolu s termínem: na začátku, pak znovu před koncem, vždy v 8:00 (minuty před půlnocí dne termínu, items.remind) */
const remindAt = (...days) => days.map((n) => n * 1440 - 480).join(",");
const REMIND = { stk: remindAt(30, 7, 1), ins: remindAt(30, 7, 1), vig: remindAt(14, 3, 1) };

const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
const day = (s) => new Date(s + "T12:00:00Z");
export function addDaysIso(s, n) { const d = day(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
export function addMonthsIso(s, n) {
  const [y, m, d] = s.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return iso(new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))));
}
export const daysBetweenIso = (a, b) => Math.round((day(b) - day(a)) / 86400000);

const byDay = (a, b) => (a.day || "").localeCompare(b.day || "") || (a.km || 0) - (b.km || 0);
const ofCar = (logs, carId) => logs.filter((l) => l.car_id === carId && l.day).sort(byDay);

/** Poslední známý stav tachometru {km, day} nebo null */
export function lastKm(logs, carId) {
  const l = ofCar(logs, carId).filter((x) => Number(x.km) > 0);
  if (!l.length) return null;
  const best = l.reduce((a, b) => (Number(b.km) >= Number(a.km) ? b : a));
  return { km: Number(best.km), day: best.day };
}

/** Kolik km auto najede za den (z prvního a posledního stavu, aspoň 14 dní od sebe), jinak 0 */
export function kmPerDay(logs, carId) {
  const l = ofCar(logs, carId).filter((x) => Number(x.km) > 0);
  if (l.length < 2) return 0;
  const a = l[0], b = l[l.length - 1];
  const d = daysBetweenIso(a.day, b.day);
  if (d < 14 || Number(b.km) <= Number(a.km)) return 0;
  return (Number(b.km) - Number(a.km)) / d;
}

/** Poslední výměna oleje (záznam) nebo null */
export function lastOil(logs, carId) {
  const l = ofCar(logs, carId).filter((x) => x.oil);
  return l.length ? l[l.length - 1] : null;
}

/** Stav km při výměně oleje: zapsaný, jinak z nejbližšího stavu tachometru (do měsíce), jinak odhad podle nájezdu; 0 = neví se */
function oilKm(o, logs, carId) {
  if (Number(o.km) > 0) return Number(o.km);
  const far = (x) => Math.abs(daysBetweenIso(o.day, x.day));
  const near = ofCar(logs, carId).filter((x) => Number(x.km) > 0).sort((a, b) => far(a) - far(b))[0];
  if (!near) return 0;
  const est = Number(near.km) + kmPerDay(logs, carId) * daysBetweenIso(near.day, o.day);
  return far(near) <= 31 || kmPerDay(logs, carId) > 0 ? Math.max(0, Math.round(est / 100) * 100) : 0;
}

/** Příští výměna oleje: {date, km} podle toho, co nastane dřív (měsíce, nebo najeté km odhadem), nebo null */
export function oilDue(car, logs, today) {
  const o = lastOil(logs, car.id);
  if (!o) return null;
  const months = car.oil_months == null ? 12 : Number(car.oil_months);
  const every = car.oil_km == null ? 15000 : Number(car.oil_km);
  let date = months > 0 ? addMonthsIso(o.day, months) : null;
  const from = every > 0 ? oilKm(o, logs, car.id) : 0;
  const km = from > 0 ? from + every : null;
  const now = lastKm(logs, car.id), rate = kmPerDay(logs, car.id);
  if (km && now && rate > 0) {
    const est = addDaysIso(now.day, Math.max(0, Math.round((km - now.km) / rate)));
    if (!date || est < date) date = est;
  }
  if (km && now && now.km >= km && (!date || today < date)) date = today;
  return { date, km };
}

/** Co je teď na autě: poslední přezutí, jinak ručně zadané (summer / winter / "") */
export function mountedOf(car, logs) {
  const l = ofCar(logs, car.id).filter((x) => (x.kind === "prezuti" || x.kind === "pneu") && x.season);
  const sw = l.filter((x) => x.kind === "prezuti");
  if (sw.length && (!car.mounted_day || sw[sw.length - 1].day >= car.mounted_day)) return sw[sw.length - 1].season;
  return car.mounted || "";
}

/** Příští přezutí {date, to} podle toho, co je na autě, nebo null (nevíme) */
export function swapDue(mounted, today) {
  if (mounted !== "summer" && mounted !== "winter") return null;
  const to = mounted === "summer" ? "winter" : "summer";
  const md = to === "winter" ? SWAP_WINTER : SWAP_SUMMER;
  const y = Number(today.slice(0, 4));
  // Letní na autě v zimě (po 15. 10. a do jara): přezout hned
  const thisYear = y + "-" + md;
  if (to === "winter") {
    if (today >= thisYear || today.slice(5) < "03-31") return { date: today, to };
    return { date: thisYear, to };
  }
  // Zimní na autě: od dubna do podzimu hned, jinak nejbližší duben
  if (today >= thisYear && today.slice(5) < "10-01") return { date: today, to };
  return { date: today < thisYear ? thisYear : (y + 1) + "-" + md, to };
}

/** Kolik km auto najelo na sadě pneumatik (součet období, kdy byla na autě, podle přezutí se stavem km) */
export function tireKm(logs, carId, season) {
  const sw = ofCar(logs, carId).filter((x) => x.kind === "prezuti" && x.season && Number(x.km) > 0);
  const now = lastKm(logs, carId);
  let sum = 0;
  sw.forEach((x, k) => {
    if (x.season !== season) return;
    const next = sw[k + 1];
    const end = next ? Number(next.km) : now ? now.km : Number(x.km);
    if (end > Number(x.km)) sum += end - Number(x.km);
  });
  return sum;
}

/** Stav sady pneumatik: "ok" / "warn" / "bad" podle stáří (rok výroby, DOT) a hloubky vzorku */
export function tireState(set, season, today) {
  if (!set) return "";
  // Bez roku výroby počítáme od koupě; bez roku i vzorku se o stavu nedá říct nic
  const y = Number(set.dot) || Number(String(set.bought || "").slice(0, 4));
  if (!(y > 1990) && !(Number(set.depth) > 0)) return "";
  let st = "ok";
  if (y > 1990) {
    const age = Number(today.slice(0, 4)) - y;
    if (age >= TIRE_OLD) st = "bad"; else if (age >= TIRE_OLD - 1) st = "warn";
  }
  const dep = Number(set.depth), min = TIRE_MIN[season] || 3;
  if (dep > 0) { if (dep < min) st = "bad"; else if (dep < min + 1 && st === "ok") st = "warn"; }
  return st;
}

/** Semafor podle data: červená po termínu nebo do 7 dní, oranžová do `soon` dní */
export function dateState(date, today, soon = 30) {
  if (!date) return "";
  if (date < addDaysIso(today, 7)) return "bad";
  return date <= addDaysIso(today, soon) ? "warn" : "ok";
}

/** Ke které sezoně přezutí patří („winter2026“): zimní od podzimu do jara, letní podle dubna */
function swapCycle(to, date) {
  const y = Number(date.slice(0, 4));
  return to + (to === "winter" && date.slice(5) < "07-01" ? y - 1 : y);
}

/** Od kdy je na autě nesprávná sada: skutečný začátek sezony, ne dnešek */
function swapSince(swap, today) {
  if (swap.date !== today) return swap.date;
  const d = today.slice(0, 4) + "-" + (swap.to === "winter" ? SWAP_WINTER : SWAP_SUMMER);
  return d <= today ? d : Number(today.slice(0, 4)) - 1 + d.slice(4);
}

/**
 * Připomínky (obyčejné úkoly), které má auto mít: druh → {date, from, cycle, ...údaje pro název} nebo null.
 * date = skutečný termín (po něm je úkol po termínu), from = od kdy se o něj starat; cycle je stálé, dokud nepřijde
 * opravdu nový termín (nová platnost, další výměna oleje, další sezona, nově zapsané km). remind = upozornění předem.
 */
export function carReminders(car, logs, today) {
  const out = {};
  const until = (key, d) => (d ? { date: d, from: addDaysIso(d, -WARN[key]), until: d, cycle: d, remind: REMIND[key] } : null);
  // Ještě dva měsíce po konci platnosti: právě propadlé ručení nebo známka se nesmí tiše ztratit
  for (const key of ["stk", "ins", "vig"]) {
    const d = car[key + "_until"];
    out[key] = d && d >= addDaysIso(today, -60) ? until(key, d) : null;
  }
  const oil = oilDue(car, logs, today), km = lastKm(logs, car.id);
  // Kilometry už jsou najeté: termín je den, kdy se to zjistilo
  const oilDay = oil?.date && oil.km && km && km.km >= oil.km && km.day < oil.date ? km.day : oil?.date;
  out.oil = oilDay ? { date: oilDay, from: oilDay, km: oil.km, cycle: lastOil(logs, car.id).day } : null;
  const swap = swapDue(mountedOf(car, logs), today);
  out.swap = swap ? { ...swap, date: swapSince(swap, today), from: swap.date, cycle: swapCycle(swap.to, swap.date) } : null;
  const born = String(car.created_at || "").slice(0, 10), kmDay = km ? addDaysIso(km.day, KM_EVERY) : born ? addDaysIso(born, KM_FIRST) : today;
  out.km = !km && today < kmDay ? null : { date: kmDay, from: kmDay, cycle: km ? km.day : "none" };
  return out;
}

/** Odkaz na úkol u auta (cars.tasks): „id|termín|cycle“; starší zápisy cycle nemají */
export function readTaskLink(s) {
  const [id = "", date = "", cycle = ""] = String(s || "").split("|");
  return { id, date, cycle };
}
export const taskLink = (id, want) => [id, want.date, want.cycle].join("|");
/** Tachometr připomenutý znovu za týden má termín ode dne, kdy se vrátil, ne ten původní */
export const wantNow = (key, want, link) => (key === "km" && link.cycle === want.cycle && link.date > want.date ? { ...want, date: link.date } : want);
/** Termín nového úkolu: znovu připomenutý tachometr dnes, jinak skutečný */
export const newTaskDate = (key, want, link, today) => (key === "km" && link.cycle === want.cycle && want.date < today ? today : want.date);

// Text od aplikace se pozná podle slov, čísla a data se v něm mění
const words = (s) => String(s || "").replace(/[\d\s.,/:\u00a0\u202f\u2066-\u2069-]+/g, "").toLowerCase();
/**
 * Co změnit na nesplněném úkolu u auta, nebo null. Den, název a poznámku, které si člověk upravil sám, nechá být,
 * dokud nepřijde opravdu nový termín (jiné cycle). link = poslední odkaz (jaký den nastavila aplikace).
 */
export function taskUpdate(task, want, link, title, note) {
  const fresh = link.id !== task.id || (!!link.cycle && link.cycle !== want.cycle), p = {};
  if (task.date !== want.date && (fresh || task.date === link.date)) p.date = want.date;
  if (task.title !== title && (fresh || words(task.title) === words(title))) p.title = title;
  if ((task.note || "") !== note && (!task.note || words(task.note) === words(note))) p.note = note;
  // Úkoly založené dřív, než měly vlastní upozornění („off“ = člověk ho vypnul)
  if (want.remind && !task.remind) p.remind = want.remind;
  return Object.keys(p).length ? p : null;
}

/**
 * Má místo odškrtnutého (nebo smazaného) úkolu přijít nový? Až s novým termínem, ne druhý den.
 * Tachometr navíc za týden, když nikdo nezapsal km. doneDay = den odškrtnutí.
 */
export function reminderAgain(key, want, link, doneDay, today) {
  if (link.cycle ? link.cycle !== want.cycle : want.from > today && link.date !== want.from && link.date !== want.date) return true;
  return key === "km" && want.from <= today && today >= addDaysIso(doneDay, KM_AGAIN);
}

// ---------- Názvy úkolů ----------
// Úkol vidí celá rodina, ale uložený je v jazyce toho, komu vznikl. Každý ho proto čte ve svém (carTaskLocal).
// txt(jazyk, klíč, ...údaje) = text ze slovníku, day(jazyk, datum) = datum v zápisu toho jazyka.
export const CAR_TASKS = ["stk", "oil", "swap", "km", "ins", "vig"];
/** Název a poznámka úkolu {title, note} v jazyce lang
 * @param {(n: any) => string} [num] */
export function carTaskText(key, want, name, lang, txt, day, num = String) {
  const title = key === "swap" ? txt(lang, "car.t.swap", name, txt(lang, "car." + want.to)) : want.until ? txt(lang, "car.t." + key, name, day(lang, want.until)) : txt(lang, "car.t." + key, name);
  return { title, note: key === "km" ? txt(lang, "car.t.kmNote") : key === "oil" && want.km ? txt(lang, "car.t.oilNote", num(want.km)) : "" };
}
const shapes = new Map();
/** Rozebere text podle vzoru ze slovníku: [údaje], nebo null */
function parseBy(tpl, text) {
  if (!shapes.has(tpl)) shapes.set(tpl, { re: new RegExp("^" + tpl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[\u0001\u0002]/g, "(.+)") + "$", "u"), swap: tpl.indexOf("\u0002") >= 0 && tpl.indexOf("\u0002") < tpl.indexOf("\u0001") });
  const s = shapes.get(tpl), m = s.re.exec(text);
  return m && (s.swap ? [m[2], m[1]] : m.slice(1));
}
/**
 * Přeloží úkol auta do jazyka lang, když jeho text založila aplikace; co si člověk přepsal, zůstane.
 * item = {title, note, date, source}; vrací {title, note, source}.
 */
export function carTaskLocal(item, lang, langs, txt, day) {
  const all = [lang, ...langs.filter((l) => l !== lang)], out = { title: item.title, note: item.note, source: item.source };
  if (!item.source || !all.some((l) => txt(l, "car.title") === item.source)) return out;
  out.source = txt(lang, "car.title");
  title: for (const l of all) {
    for (const key of CAR_TASKS) for (const to of key === "swap" ? ["summer", "winter"] : [""]) {
      const m = parseBy(txt(l, "car.t." + key, "\u0001", to ? txt(l, "car." + to) : "\u0002"), item.title);
      if (!m) continue;
      if (l !== lang) {
        const name = m[0] === txt(l, "car.defName") ? txt(lang, "car.defName") : m[0];
        out.title = txt(lang, "car.t." + key, name, to ? txt(lang, "car." + to) : item.date && m[1] === day(l, item.date) ? day(lang, item.date) : m[1]);
      }
      break title;
    }
  }
  if (item.note) for (const l of all) {
    const m = parseBy(txt(l, "car.t.oilNote", "\u0001"), item.note), km = m && /^[\d\s.,’']+$/.test(m[0]) ? m : null;
    if (item.note === txt(l, "car.t.kmNote")) { out.note = txt(lang, "car.t.kmNote"); break; }
    if (km) { if (l !== lang) out.note = txt(lang, "car.t.oilNote", km[0]); break; }
  }
  return out;
}

/** Náklady: součet cen záznamů od data `from` (včetně), po druzích; km, doklad o autě a bez ceny se nepočítají */
export function carCosts(logs, carId, from) {
  const by = {}; let sum = 0;
  for (const l of logs) {
    // Stav km a doklad o autě (cena auta) nejsou náklady na údržbu
    if (l.car_id !== carId || l.price == null || l.kind === "km" || l.kind === "doklad") continue;
    if (from && (!l.day || l.day < from)) continue;
    const p = Number(l.price); if (!isFinite(p)) continue;
    by[l.kind] = (by[l.kind] || 0) + p; sum += p;
  }
  return { sum, by };
}

/** Normalizovaná SPZ pro porovnání („1AB 2345“ = „1AB2345“) */
export const plateKey = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

// Je účtenka kolem auta (tankování, servis, díly, známka)? Podle toho se u ní nabídne „Přidat do auta“.
// Bez diakritiky, ve všech jazycích aplikace. START = začátek slova, WHOLE = celé slovo („auto“ ano, „automatická pračka“ ne).
const CAR_START = "autoservis|autodil|autobater|autokosmet|autoleka|autopotah|autosedac|autosalon|autokelly|autodoc|automobil|autolack|autoteil|autowasch|autowerk|autoczesc|autoricamb|autorepar|autobedarf"
  + "|vozidl|vehic|fahrzeug|samochod|voiture|pneu|reifen|neumatic|opony|opona|sterac|stierac|wiper|scheibenwisch|wycieracz|limpiaparabris|essuie glace|tergicristall|silecek"
  + "|brzd|brems|hamulc|pastiglie freno|pastillas de freno|plaquettes|olejovy filt|filtr oleje|vzduchovy filt|kabinovy filt|zapalovaci svic|chladici kapal|ostrikovac|nemrznouc|motorovy olej|motorolej|motorol(?!a)|motor oil|engine oil|huile moteur|olio motore|aceite de motor|oleo de motor|oleo do motor|olej silnik|motor yag"
  + "|benzin|naft|natural 9|diesel|gasolin|gasoil|gasole|gazole|gasolio|petrol|paliw|palivo|pohonne hmot|kraftstoff|carburant|combustiv|combustib|akaryakit|adblue|tankov|totalenerg|eurooil|euro oil|robin oil|tank ono|circle k|repsol|cepsa|lukoil|slovnaft|ipiranga"
  + "|prezut|technicka kontrol|controle techn|warsztat|autowarsztat|officina|oficina mec|dalnicni znam|dialnicna znam|vignett|vinet|norauto|feu vert|halfords|kwik fit|euromaster|auto kelly";
const CAR_WHOLE = "auto|auta|autem|car|coche|carro|araba|kfz|tuv|stk|itv|phm|lpg|cng|tire|tires|tyre|tyres|gomme|lastik|lastigi|brake|brakes|freno|frenos|frein|freins|fren|orlen|shell|omv|mol|aral|esso|bp|eni|agip|opet|atu|sp95|sp98|e10|\\d{1,2}w ?\\d{2}";
const CAR_RE = new RegExp("(?<![\\p{L}\\p{N}])(?:(?:" + CAR_START + ")|(?:" + CAR_WHOLE + ")(?![\\p{L}\\p{N}]))", "u");
const CAR_OTHER = /سيار|بنزين|وقود|ديزل|إطار|زيت المحرك|(?<![\p{L}\p{M}])(?:कार|गाड़ी|टायर|पेट्रोल|डीज़ल|डीजल|इंजन)(?![\p{L}\p{M}])|(?<![\p{L}\p{M}])(?:автомоб|автосервіс|автозапчаст|автомийк|автотовар|бензин|дизел|дизпал|пальн(?!ик)|моторн\p{L}* (?:олив|олі|масл)|техогляд|віньєт|шиномонтаж|гальм|склоочисн|омивач|антифриз|окко|укрнафт|(?:авто|авта|шина|шини|шин|сто|азс|азк|wog|дп|а-?95|а-?92)(?![\p{L}\p{N}]))/u;
export function isCarDoc(r){
  const s = [r?.shop, r?.product, r?.note, ...(r?.lines || []).map(l => l?.name)].filter(Boolean).join(" | ").toLowerCase();
  return CAR_OTHER.test(s) || CAR_RE.test(s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/-/g, " "));
}
