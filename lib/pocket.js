// Kapesné a Táta Banka: výpočty bez obrazovky a bez databáze. Sdílí je aplikace (lib/aloiz-app.js), ranní souhrn (lib/pocket-server.ts) a testy (scripts/pocket.test.mjs).
//
// Účet (pocket_accounts): amount + period + pay_day = kapesné, to_bank = kolik z něj jde rovnou do banky, rate (%) + rate_period = úrok a jak často se připisuje,
// cap = nejvyšší úročená částka (null = bez omezení), pay_from = od kdy se hlídají výplaty, int_to = den, do kterého už je úrok připsaný.
// to_stash = kolik z kapesného jde do trezoru. Pohyb (pocket_moves): amount = změna zůstatku v bance (se znaménkem), stash = změna v trezoru, cash = kolik dítě dostalo do ruky, key = pojistka proti dvojímu zápisu.
// U korun se úrok připisuje tak, aby zůstatek vyšel na celé koruny. Zbylé haléře se neztratí: počítají se do dalšího připsání (extra u pohybu int),
// a dokud úrok nedá ani korunu, nepřipíše se nic a int_to čeká. Jinak by malé úspory nikdy nic nevydělaly.
// Úrok se počítá jako v bance: každý den ze zůstatku na konci dne, připíše se v pondělí (týdně) nebo prvního (měsíčně) a dál se úročí taky.

/** Od kterého tarifu modul je (2 = Zlatá klasika, 1 = každý placený, 0 = zdarma). Jediné místo, kde se to mění; texty pm.needPlan, plan.* a FAQ se upraví zvlášť. */
export const POCKET_TIER = 2;
export const RATE_MAX = 20;            // víc než 20 % za týden nebo měsíc by rodiče zruinovalo
export const VAULT_MONTHS = [1, 3, 6, 12];
const YEARS = 10;                      // dál se cíle nepočítají

const at = s => new Date(s + "T12:00:00Z");
export const addDays = (s, n) => { const d = at(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** Stejný den o n měsíců později (31. 1. + 1 = 28. 2.). */
export const addMonths = (s, n) => { const d = at(s), day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
  d.setUTCDate(Math.min(day, monthLen(d.toISOString().slice(0, 10)))); return d.toISOString().slice(0, 10); };
export const daysBetween = (a, b) => Math.round((at(b) - at(a)) / 86400000);
const monthLen = s => new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7), 0)).getUTCDate();
const weekday = s => at(s).getUTCDay() || 7; // 1 = pondělí … 7 = neděle
export const r2 = n => Math.round((n + Math.sign(n) * 1e-9) * 100) / 100;
const num = x => Number(x) || 0;
/** Koruny jen celé (uživatel 29. 12.): do 49 haléřů dolů, od 50 nahoru. Ostatní měny na setiny. */
export const roundCur = (n, cur) => cur === "CZK" ? Math.sign(n) * Math.round(Math.abs(r2(n))) || 0 : r2(n);

// ---------- kapesné ----------
/** Je to den výplaty? pay_day: týdně 1–7, měsíčně den v měsíci (31 = poslední den). */
export const isPayday = (a, day) => a.period === "month" ? +day.slice(8) === Math.min(num(a.pay_day), monthLen(day)) : weekday(day) === num(a.pay_day);
export const payKey = day => "pay:" + day;
/** Dny výplaty, které ještě nikdo nevyřídil (nejstarší první). */
export function dueDays(a, moves, today){
  if (!(num(a.amount) > 0)) return [];
  const done = new Set(moves.map(m => m.key).filter(Boolean)), out = [];
  for (let d = a.pay_from; d <= today && out.length < 60; d = addDays(d, 1)) if (isPayday(a, d) && !done.has(payKey(d))) out.push(d);
  return out;
}
/** První den výplaty po dni `after`. */
export function nextPayday(a, after){
  for (let k = 1; k <= 62; k++){ const d = addDays(after, k); if (isPayday(a, d)) return d; }
  return "";
}

/** Příští výplata, která ještě není vyřízená předem. */
export function nextOpenPay(a, moves, after){
  let d = nextPayday(a, after);
  while (d && moves.some(m => m.key === payKey(d))) d = nextPayday(a, d);
  return d;
}
/** Co jde vyplatit jedním ťuknutím: všechny prošlé výplaty, jinak nejbližší do šesti dnů. Do druhého dne po výplatě nic, ať druhé ťuknutí nevyplatí další týden. */
export function openDays(a, moves, today){
  const due = dueDays(a, moves, today);
  if (due.length || !(num(a.amount) > 0)) return due;
  const next = nextPayday(a, today);
  return next && next <= addDays(today, 6) && !moves.some(m => m.key === payKey(next) || m.kind === "pay" && m.day > addDays(today, -2)) ? [next] : [];
}

// ---------- kam peníze jdou ----------
// Tři místa naráz (uživatel 29. 12.): na ruku (cash, dál se nesleduje), do trezoru u rodiče bez úroku (stash) a do Táta Banky s úrokem (amount).
/** Rozdělení pravidelného kapesného podle nastavení. */
export function payParts(a){
  const all = num(a.amount), bank = a.bank_on ? Math.min(num(a.to_bank), all) : 0, stash = Math.min(num(a.to_stash), r2(all - bank));
  return {hand: r2(all - bank - stash), stash, bank};
}
// ---------- práce za odměnu ----------
// Potvrzená práce je pohyb job (odměna v extra), který s penězi nehne. Zaplatí ji až výplata, která má její id v jobs:
// jeden zápis, takže se nemůže vyplatit dvakrát, a po smazání výplaty práce zase čeká.
/** Potvrzené práce, které ještě nikdo nezaplatil (nejstarší první). */
export function openJobs(moves){
  const paid = new Set(moves.flatMap(m => m.jobs || []));
  return moves.filter(m => m.kind === "job" && !paid.has(m.id)).sort((a, b) => a.day.localeCompare(b.day) || String(a.created_at || "").localeCompare(String(b.created_at || "")) || String(a.id).localeCompare(String(b.id)));
}
export const jobSum = jobs => r2(jobs.reduce((n, m) => n + num(m.extra), 0));
/** Odměna jde tam, kam jde největší část kapesného; při shodě a bez kapesného na ruku. */
export function withBonus(p, bonus){
  const to = ["hand", "stash", "bank"].reduce((a, b) => p[b] > p[a] ? b : a);
  return {...p, [to]: r2(p[to] + bonus)};
}
export const rewardKey = jobs => "jobs:" + jobs[0].id;
/** Kolik je v trezoru. */
export const stashSum = moves => r2(moves.reduce((n, m) => n + num(m.stash), 0));
/** Dřív byl trezor jen „banka s nulovým úrokem“: její zůstatek se jednou přesune do trezoru. null = není co převádět. */
export function toStash(a, moves, today){
  if (!a.bank_on || num(a.rate) > 0 || a.to_stash == null) return null;
  const n = balance(moves);
  return {add: n > 0 ? [{kind: "move", day: today, amount: -n, stash: n, key: "mig:" + today}] : [], set: {bank_on: false, to_stash: num(a.to_bank), to_bank: 0}};
}

// ---------- banka ----------
export const balance = moves => r2(moves.reduce((n, m) => n + num(m.amount), 0));
export const interestSum = moves => r2(moves.reduce((n, m) => n + (m.kind === "int" ? num(m.amount) : m.kind === "unlock" ? num(m.extra) : 0), 0));
export const vaultKey = id => "vault:" + id;
/** Zamčené peníze, které se ještě nevrátily. back = kolik se na konci vrátí. */
export function openVaults(moves, cur){
  const done = new Set(moves.map(m => m.key).filter(Boolean));
  return moves.filter(m => m.kind === "lock" && !done.has(vaultKey(m.id))).map(m => ({id: m.id, amount: -num(m.amount), rate: num(m.rate), until: m.until, back: roundCur(-num(m.amount) * (1 + num(m.rate) / 100), cur)}))
    .sort((a, b) => a.until.localeCompare(b.until));
}
const isBoundary = (a, day) => a.rate_period === "month" ? day.slice(8) === "01" : weekday(day) === 1;
/** Úrok za jeden den z daného zůstatku (nezaokrouhlený). */
const dayInterest = (a, day, bal) => {
  const base = a.cap == null || a.cap === "" ? bal : Math.min(bal, num(a.cap));
  return base > 0 ? base * num(a.rate) / 100 / (a.rate_period === "month" ? monthLen(day) : 7) : 0;
};
/** Kolik z naběhlého úroku připsat k zůstatku bal. rest = co zbude na příště, wait = zatím nic, počítat dál od stejného dne. */
function credit(a, bal, acc){
  if (a.currency !== "CZK") return {n: Math.max(0, r2(acc)), rest: 0};
  const n = acc > 0 ? r2(roundCur(bal + acc, "CZK") - bal) : 0;
  return n > 0 ? {n, rest: r2(acc - n)} : {n: 0, rest: acc, wait: acc !== 0};
}
/** Haléře, které zbyly z posledního připsání. */
const carry = (a, moves) => a.currency === "CZK" ? num(moves.find(m => m.kind === "int" && m.day === a.int_to)?.extra) : 0;
/** Kdy se příště připíše úrok. */
export function nextInterestDay(a, today){ for (let k = 1; ; k++){ const d = addDays(today, k); if (isBoundary(a, d)) return d; } }

/**
 * Co má banka připsat do dneška: vrácené trezory a úroky. add = nové pohyby, int_to = nová hodnota účtu.
 * Stejný vstup dá vždy stejný výsledek a každý pohyb má key, takže ho dva telefony naráz nezapíšou dvakrát.
 */
export function bankPosts(a, moves, today){
  const add = [], vaults = openVaults(moves, a.currency), start = a.int_to;
  // Trezor se vrátí, i když je banka vypnutá
  if (!a.bank_on) return {add: vaults.filter(v => v.until <= today).map(v => vaultBack(v, v.until)), int_to: start};
  const byDay = new Map();
  let bal = 0, acc = carry(a, moves), last = start;
  for (const m of moves) if (m.day < start) bal += num(m.amount); else byDay.set(m.day, (byDay.get(m.day) || 0) + num(m.amount));
  for (const v of vaults) if (v.until < start && v.until <= today){ add.push(vaultBack(v, v.until)); bal += v.back; }
  for (let d = start; d <= today; d = addDays(d, 1)){
    if (isBoundary(a, d)){
      const c = d > start ? credit(a, bal, acc) : {n: 0, rest: acc, wait: true}; acc = c.rest;
      if (!c.wait) last = d;
      if (c.n > 0){ add.push({kind: "int", day: d, amount: c.n, key: "int:" + d, ...(c.rest ? {extra: c.rest} : {})}); bal = r2(bal + c.n); }
    }
    for (const v of vaults) if (v.until === d){ add.push(vaultBack(v, d)); bal += v.back; }
    bal += byDay.get(d) || 0;
    if (d < today) acc += dayInterest(a, d, bal);
  }
  return {add, int_to: last};
}
/** Úrok, který už naběhl, ale banka ho ještě nepřipsala (dny od int_to do včerejška). */
export function accrued(a, moves, today){
  let acc = a.bank_on ? carry(a, moves) : 0;
  if (a.bank_on) for (let d = a.int_to; d < today; d = addDays(d, 1)) acc += dayInterest(a, d, moves.reduce((n, m) => m.day <= d ? n + num(m.amount) : n, 0));
  return acc;
}
/** Vypořádání před změnou úroku: {n, rest} k připsání dnes. */
export const settle = (a, moves, today) => credit(a, balance(moves), accrued(a, moves, today));
const vaultBack = (v, day) => ({kind: "unlock", day, amount: v.back, extra: r2(v.back - v.amount), key: vaultKey(v.id)});

/**
 * Budoucnost den po dni: s pravidelným vkladem `deposit` v každý den výplaty a s úroky (nebo bez nich).
 * stash a toStash = kolik je v trezoru a kolik tam každou výplatu přibude (počítá se jen do cíle, stop dostane součet).
 * Vrací [{day, bal, put, int}]: bal = v bance k mání, put = vložené peníze (i v trezoru), int = všechny úroky. První bod je dnešek.
 */
export function forecast(a, moves, today, days, {deposit = 0, interest = true, stop = null, stash = 0, toStash = 0} = {}){
  let bal = balance(moves);
  const vaults = openVaults(moves, a.currency), locked = vaults.reduce((n, v) => n + v.amount, 0), on = interest && a.bank_on;
  let int = Math.min(interestSum(moves), bal + locked), put = bal + locked - int;
  let acc = on ? accrued(a, moves, today) : 0;
  const out = [{day: today, bal: r2(bal), put: r2(put), int: r2(int), stash: r2(stash)}];
  if (stop?.(bal + stash)) return out;
  if (on) acc += dayInterest(a, today, bal);
  for (let k = 1; k <= days; k++){
    const d = addDays(today, k);
    if (on && isBoundary(a, d)){ const c = credit(a, bal, acc); acc = c.rest; bal = r2(bal + c.n); int += c.n; }
    for (const v of vaults) if (v.until === d){ const back = interest ? v.back : v.amount; bal += back; int += back - v.amount; }
    if ((deposit > 0 || toStash > 0) && isPayday(a, d) && !moves.some(m => m.key === payKey(d))){ bal += deposit; put += deposit; stash += toStash; }
    out.push({day: d, bal: r2(bal), put: r2(put), int: r2(int), stash: r2(stash)});
    if (stop?.(r2(bal + stash))) return out;
    if (on) acc += dayInterest(a, d, bal);
  }
  return out;
}
/** První den, kdy bude v bance a trezoru dohromady aspoň `amount`, nebo "" když to do deseti let nevyjde. */
export function goalDay(a, moves, today, amount, o = {}){
  let have = 0;
  const end = forecast(a, moves, today, YEARS * 366, {...o, stop: n => { have = n; return n >= amount; }}).at(-1);
  return have >= amount ? end.day : "";
}
/** Cesta k cíli den po dni až do `day`: vložené peníze (banka i trezor) a úroky. Zamčené peníze se počítají, až se odemknou, stejně jako v goalDay. */
export const goalPath = (a, moves, today, day, o = {}) => forecast(a, moves, today, daysBetween(today, day), o)
  .map(p => { const all = r2(p.bal + p.stash), int = Math.min(p.int, p.bal); return {day: p.day, put: r2(all - int), int}; });
/** Kolik dní je `months` měsíců dopředu. Týdenní kapesné se počítá na celé týdny (52 za rok): přesný rok má o den víc a ten by občas přidal 53. výplatu. */
export const pocketSpan = (a, today, months) => a.period === "month" ? daysBetween(today, addMonths(today, months)) : Math.round(months * 52 / 12) * 7;
/** Kolik bude v bance po roce, když se od nuly každou výplatu uloží n (52 týdnů nebo 12 měsíců; pro rodiče při nastavování úroku). */
export const afterYear = (a, n, today) => forecast({...a, bank_on: true, int_to: today}, [], today, pocketSpan(a, today, 12), {deposit: n}).at(-1).bal;
/** Nabídnutý úrok trezoru: půldruhanásobek toho, co by peníze za tu dobu vydělaly v bance (zaokrouhleno na půl procenta). */
export function vaultRate(a, months){
  const k = a.rate_period === "month" ? months : months * 52 / 12;
  return Math.max(1, Math.min(200, Math.round(((1 + num(a.rate) / 100) ** k - 1) * 150 * 2) / 2));
}
/** Částka z políčka: „1 250,50“ i „1250.5“. NaN, když to číslo není. */
export function readAmount(s){
  const x = String(s ?? "").replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/[०-९]/g, c => c.charCodeAt(0) - 0x966).replace(/[\s\u00a0\u202f']/g, "").replace(/[,٫](?=\d{1,2}$)/, ".").replace(/[,٬]/g, "").replace(/\.(?=\d{3}(\D|$))(?=.*)/g, "");
  return /^\d+(\.\d+)?$/.test(x) ? r2(Number(x)) : NaN;
}
/**
 * Od kdy hlídat výplaty po změně dne nebo období: nevyřízené zůstanou, vyřízené se podle nového rozvrhu neobjeví znovu.
 */
export function newPayFrom(a, moves, today){
  const last = moves.map(m => /^pay:/.test(m.key || "") ? m.key.slice(4) : "").sort().at(-1), next = last ? addDays(last, 1) : "";
  if (!dueDays(a, moves, today).length) return next > today ? next : today; // vyplaceno předem
  return next > a.pay_from ? next : a.pay_from;
}
/** Smí se pohyb smazat? Jen dokud z něj banka nepřipsala úrok a zůstatek banky ani trezoru by nespadl pod nulu. */
export const canDelete = (a, moves, m) => ["pay", "in", "out", "move", "reward"].includes(m.kind) && !/^mig:/.test(m.key || "") && stashSum(moves) - num(m.stash) >= 0
  && (!num(m.amount) || (m.day >= a.int_to || !(num(a.rate) > 0) && !moves.some(x => x.kind === "int" && x.day > m.day)) && balance(moves) - num(m.amount) >= 0);

/**
 * Co vidí dítě přes odkaz (app/kapesne/[token]): stejná čísla jako v aplikaci. Úroky, které aplikace ještě nepřipsala, se jen dopočítají, nic se nezapisuje.
 */
export function kidView(account, all, goals, today){
  let a = account, moves = all;
  const g = toStash(a, moves, today);
  if (g){ moves = [...moves, ...g.add]; a = {...a, ...g.set}; }
  const p = bankPosts(a, moves, today);
  moves = [...moves, ...p.add]; a = {...a, int_to: p.int_to};
  const cur = a.currency, bal = balance(moves), st = stashSum(moves), sum = r2(bal + st), parts = payParts(a), jobs = openJobs(moves);
  const plan = {deposit: parts.bank, toStash: parts.stash, stash: st};
  return {
    bank: roundCur(bal, cur), stash: roundCur(st, cur), all: roundCur(sum, cur), earned: roundCur(interestSum(moves), cur),
    pay: num(a.amount), next: num(a.amount) > 0 ? nextOpenPay(a, moves, addDays(today, -1)) : "",
    vaults: openVaults(moves, cur), jobs: jobs.map(m => ({id: m.id, name: String(m.note || ""), day: m.day, amount: num(m.extra)})), jobSum: jobSum(jobs),
    goals: goals.map(x => { const n = num(x.amount), got = sum >= n;
      return {id: x.id, name: x.name, amount: n, got, pct: Math.floor(Math.min(100, Math.max(0, sum) / n * 100)), day: got ? "" : goalDay(a, moves, today, n, plan)}; }),
  };
}
