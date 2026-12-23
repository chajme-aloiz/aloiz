// Předplatné a smlouvy (17. 12. 2026): pravidelné platby (streamování, telefon, energie, posilovna, pojistky…).
// Čisté funkce bez databáze, používá je server (lib/subs-server.ts) i aplikace (lib/aloiz-app.js).
// Připomínka je obyčejný Úkol „Zrušit, nebo nechat: …“ (items.source = SUB_SOURCE), na Dnes samotný modul není.

/** Jak často se platí, v pořadí pro výběr ve formuláři */
export const PERIODS = ["month", "quarter", "half", "year", "week"];
/** Druhy předplatného (AI je pozná, v detailu jde změnit) */
export const SUB_PLAIN = ["media", "software", "sport", "sub"]; // předplatné (Netflix, aplikace, posilovna)
export const SUB_BILLS = ["phone", "rent", "insurance", "loan", "other"]; // pravidelné platby (uživatel 22. 12.: oddělit od předplatného)
/** Zálohy (uživatel 23. 12.): energie a jiné zálohy mají vlastní záložku, v Předplatném se neukazují */
export const SUB_ADV = ["energy", "advance"];
export const isAdv = s => SUB_ADV.includes(s?.category);
export const SUB_CATS = [...SUB_PLAIN, ...SUB_BILLS, ...SUB_ADV];
export const isBill = c => !SUB_PLAIN.includes(c);
const GUESS = {
  phone: /\b(o2|t ?mobile|vodafone|upc|telefon|mobil|internet|orange|telekom)\b/, energy: /\b(cez|e ?on|pre|innogy|mnd|elektrina|plyn|voda|vodne|teplo|energie|energia)\b/,
  rent: /\b(najem|svj|fond oprav|druzstvo)\b/, insurance: /\b(pojist|poist|kooperativa|allianz|generali|uniqa)/, loan: /\b(hypotek|splatk|uver|pujck|leasing)/,
  media: /\b(netflix|spotify|hbo|max|disney|youtube|voyo|skyshowtime|oneplay|audible|prima)\b/, software: /\b(microsoft|adobe|google one|icloud|dropbox|canva|chatgpt|claude)\b/, sport: /\b(posilovna|fitness|gym|multisport)\b/,
};
/** Druh podle názvu při ručním zápisu, "" = nepoznám */
export const guessSub = name => { const n = String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " "); return Object.keys(GUESS).find(c => GUESS[c].test(n)) || ""; };
/** Zdroj úkolu-připomínky (items.source) */
export const SUB_SOURCE = "Předplatné";
/** Kolik dní před posledním dnem pro výpověď se objeví úkol: u ročních a smluv 14, u měsíčních a týdenních 3 */
export const LEAD_LONG = 14, LEAD_SHORT = 3;

const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
const iso = d => d.toISOString().slice(0, 10);
export function addDays(date, n){
  const [y, m, d] = date.split("-").map(Number);
  return iso(new Date(Date.UTC(y, m - 1, d + n)));
}
/** Datum o n měsíců později (31. 1. + 1 = 28./29. 2.) */
export function addMonths(date, n){
  const [y, m, d] = date.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return iso(new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))));
}
/** Datum o jedno období později */
export function step(date, period, k = 1){
  if (period === "week") return addDays(date, 7 * k);
  const m = { month: 1, quarter: 3, half: 6, year: 12 }[period];
  return m ? addMonths(date, m * k) : date;
}
/** Nejbližší platba ode dneška (včetně): z kterékoli známé platby posune o celá období dopředu */
export function nextPay(date, period, today){
  if (!isDate(date)) return "";
  if (!PERIODS.includes(period)) return date >= today ? date : "";
  let k = 0, d = date;
  while (d < today && k < 1000){ k++; d = step(date, period, k); }
  return d;
}
/** Rozpis záloh z faktury (subs.advances) seřazený podle dne: [{day, amount}]. Prázdný = platí se pravidelně podle next_pay a period. */
export function advPlan(s){
  const by = new Map();
  for (const a of Array.isArray(s?.advances) ? s.advances : []) if (isDate(a?.day) && Number(a.amount) > 0) by.set(a.day, {day: a.day, amount: Number(a.amount)});
  return [...by.values()].sort((a, b) => a.day.localeCompare(b.day)).slice(0, 60);
}
/** Platby od–do: přesně podle rozpisu, bez něj po celých obdobích do konce smlouvy */
export function payDays(s, from, to){
  const plan = advPlan(s);
  if (plan.length) return plan.filter(a => a.day >= from && a.day <= to);
  const amount = Number(s.amount), out = [];
  if (!(amount > 0)) return out;
  const end = s.auto_renew === false && s.contract_until && s.contract_until < to ? s.contract_until : to;
  let day = nextPay(s.next_pay, s.period, from);
  for (let k = 0; day && day <= end && k < 60; k++){ out.push({day, amount}); const n = step(day, s.period); if (n === day) break; day = n; }
  return out;
}
/** Uloží se rozpis s novou fakturou: co už proběhlo zůstane, budoucí termíny nahradí nový rozpis */
export function mergePlan(old, fresh){
  const next = advPlan({advances: fresh});
  if (!next.length) return advPlan({advances: old});
  return advPlan({advances: [...advPlan({advances: old}).filter(a => a.day < next[0].day), ...next]});
}
/** Kolik to dělá za měsíc (pro souhrn); null, když není částka nebo období */
export function perMonth(amount, period){
  const a = Number(amount);
  if (amount == null || amount === "" || !Number.isFinite(a)) return null;
  const f = { week: 52 / 12, month: 1, quarter: 1 / 3, half: 1 / 6, year: 1 / 12 }[period];
  return f == null ? null : a * f;
}

/** Má se u předplatného hlídat zrušení, když to člověk nezměnil? Ano u toho, co se samo prodlouží na delší dobu
 *  (smlouva na dobu určitou, roční předplatné). U měsíčních by úkol chodil každý měsíc, ty jen na přání. */
export const defaultRemind = s => s.auto_renew !== false && (isDate(s.contract_until) || s.period === "year");

/** Připomíná se u záznamu zaplacení zálohy (jinak zrušení smlouvy)? Smlouva bez rozpisu záloh hlídá konec smlouvy jako dřív. */
export const payRemind = s => isAdv(s) && (advPlan(s).length > 0 || !isDate(s.contract_until));
/** Úkol „Zaplatit zálohu“: nejbližší záloha od from, kterou už nehlídá jiný úkol s platbou (skip = dny takových úkolů) */
function payTask(s, from, skip){
  const near = day => skip.some(x => Math.abs(Date.parse(x) - Date.parse(day)) <= 7 * 86400000);
  const p = payDays(s, from, addMonths(from, 24)).find(x => !near(x.day));
  return p ? { date: p.day, repeat: "", deadline: p.day, amount: p.amount } : null;
}

/**
 * Úkol-připomínka pro předplatné, nebo null. U záloh má navíc amount (kolik zaplatit).
 * Smlouva do (contract_until): jednou, LEAD_LONG dní před posledním dnem výpovědi (konec smlouvy − výpovědní lhůta).
 * Jinak podle příští platby a období: opakovaný úkol (měsíčně, týdně, ročně) LEAD dní před platbou mínus výpovědní lhůta.
 * Vrací {date, repeat, deadline}: date = den úkolu (nejdřív dnes), deadline = poslední den pro zrušení.
 */
export function subTask(s, today, skip = []){
  if (!s.remind) return null;
  if (payRemind(s)) return payTask(s, today, skip);
  const notice = Math.max(0, Math.round(Number(s.notice_days) || 0));
  if (isDate(s.contract_until)){
    const deadline = addDays(s.contract_until, -notice);
    if (deadline < today) return null;
    const d = addDays(deadline, -LEAD_LONG);
    return { date: d < today ? today : d, repeat: "", deadline };
  }
  if (!isDate(s.next_pay) || !PERIODS.includes(s.period)) return null;
  const lead = s.period === "month" || s.period === "week" ? LEAD_SHORT : LEAD_LONG;
  // První platba, u které se ještě stihne zrušit
  let k = 0, pay = s.next_pay;
  while (addDays(pay, -notice) < today && k < 1000){ k++; pay = step(s.next_pay, s.period, k); }
  const deadline = addDays(pay, -notice);
  const d = addDays(deadline, -lead);
  const repeat = { month: "monthly", week: "weekly", year: "yearly" }[s.period] || "";
  // Když už je pozdě, první připomínka je dnes; u opakované pak další ve stejný den měsíce, pořád před platbou
  return { date: d < today ? today : d, repeat, deadline };
}

const FUEL = [/elektr|electr|strom|prad\b/, /plyn|\bgas|\bgaz/, /\bvod|water|wasser/, /tepl|heat|warme/];
/** „netflix“ = „Netflix CZ“? Porovnání názvů bez diakritiky, velikosti písmen a s.r.o. */
export function sameSub(a, b){
  const n = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/\b(s\.?\s?r\.?\s?o\.?|a\.?\s?s\.?|spol|cz|czech|republic|republika)\b/g, "").replace(/[^a-z0-9]+/g, "");
  // Elektřina a plyn od jednoho dodavatele jsou dvě různé platby
  const fuel = s => { const p = String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); return FUEL.findIndex(re => re.test(p)); };
  if (fuel(a.name) >= 0 && fuel(b.name) >= 0 && fuel(a.name) !== fuel(b.name)) return false;
  if (a.logo && b.logo && a.logo === b.logo) return true;
  const x = n(a.name), y = n(b.name);
  return !!x && !!y && (x === y || (x.length >= 4 && y.length >= 4 && (x.startsWith(y) || y.startsWith(x))));
}
