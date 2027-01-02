// Věta napsaná nebo nadiktovaná do Přidat (i do chatu) pro moduly Narozeniny, Nápady na dárky, Nemoc, Hlídač termínů a Kapesné
// (uživatel 1. 1. 2027). Čisté výpočty bez databáze; ukládá lib/own-server.ts.
import { validDay, firstDay } from "./contacts.js";
import { HEALTH_KINDS, docNamed } from "./hlidac.js";
import { balance, roundCur, r2, stashSum } from "./pocket.js";
import { isShopTitle } from "./shop.js";
import { addDaysIso } from "./car.js";
import { isRepeat, nextOccurrence } from "./repeat.js";

export const norm = s => String(s || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
export const isDay = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s + "T00:00:00Z")) && new Date(s + "T00:00:00Z").toISOString().slice(0, 10) === s;
const line = (s, n) => String(s || "").replace(/\s+/g, " ").trim().slice(0, n);

/**
 * Odpověď AI → co jde uložit (put) a u čeho něco chybí (ask: narozeniny bez dne, nemoc bez dítěte).
 * o = {today, ids: členové, self, sick: děti, které můžou být nemocné, pocket: [{id, currency}]}
 */
export function readOwn(raw, o) {
  const put = { days: [], gifts: [], sick: [], docs: [], pocket: [] }, ask = [], ids = new Set(o.ids), one = o.sick.length === 1 ? o.sick[0] : "";
  for (const x of (raw.days || []).slice(0, 20)) {
    const name = line(x.name, 80), member = ids.has(x.member) ? x.member : "";
    if (!name) continue;
    const y = Number.isInteger(x.year) && x.year >= 1800 && x.year <= Number(o.today.slice(0, 4)) ? x.year : 0;
    if (validDay(x.day, x.month, y)) put.days.push({ kind: x.kind, name, member, d: x.day, m: x.month, y });
    else ask.push({ m: "days", kind: x.kind, name });
  }
  for (const x of (raw.gifts || []).slice(0, 20)) {
    const name = line(x.name, 80), idea = line(x.idea, 200), member = ids.has(x.member) ? x.member : "";
    if (name && idea && member !== o.self) put.gifts.push({ name, member, idea });
  }
  for (const x of (raw.sick || []).slice(0, 5)) {
    const kid = o.sick.includes(x.kid) ? x.kid : one, from = isDay(x.from) ? x.from : o.today;
    const to = isDay(x.to) && x.to > from && x.to <= addDaysIso(from, 90) ? x.to : "";
    if (kid) put.sick.push({ kid, from, to }); else ask.push({ m: "sick", from, to });
  }
  for (const x of (raw.docs || []).slice(0, 10)) {
    if (!isDay(x.until)) continue;
    const named = docNamed(x);
    put.docs.push({ kind: x.kind, title: named ? line(x.title, 80) : "", who: ids.has(x.who) ? x.who : o.self || o.ids[0], until: x.until });
  }
  for (const x of (raw.pocket || []).slice(0, 10)) {
    const a = o.pocket.find(p => p.id === x.kid) || (o.pocket.length === 1 && !x.kid ? o.pocket[0] : null);
    if (!a || (x.currency && x.currency !== a.currency)) continue;
    const n = roundCur(Math.abs(Number(x.amount)) || 0, a.currency);
    if (n > 0 && n <= 1e9) put.pocket.push({ kid: a.id, out: !!x.out, amount: n, note: line(x.note, 80) });
  }
  return { put, ask };
}
export const needsHealthOk = docs => docs.some(d => HEALTH_KINDS.includes(d.kind));

/** Uložené narozeniny téhož člověka (podle člena rodiny, jinak podle jména), nebo undefined */
export function findAnn(rows, x) {
  const all = rows.filter(r => r.kind === x.kind && r.due_date);
  return (x.member && all.find(r => r.pay?.member === x.member)) || all.find(r => norm(r.pay?.name) === norm(x.name));
}
/** Sloupce narozenin: u už uložených se rok, který člověk neřekl, zachová */
export function annCols(x, old, today) {
  const y = x.y || Number(old?.pay?.year) || 0, same = old && old.due_date.slice(5) === firstDay(x, today).slice(5);
  return { due_date: same && old.due_date.slice(0, 4) >= String(y) ? old.due_date : firstDay({ ...x, y }, today),
    pay: { ...(old?.pay || {}), name: old?.pay?.name || x.name, year: y, ...(x.member && x.kind === "bday" ? { member: x.member } : {}) } };
}

/** Nemoc, na kterou nová zpráva navazuje („ještě do pátku“): prodlouží se, místo aby vznikla druhá */
export function joinSick(rows, x) {
  const old = rows.find(r => r.child_id === x.kid && (r.end_date || r.due_date) >= addDaysIso(x.from, -1) && r.due_date <= addDaysIso(x.to || x.from, 1));
  // Nový konec platí, i když je dřív; bez něj zůstane ten uložený
  const from = old && old.due_date < x.from ? old.due_date : x.from, end = x.to || [x.from, old?.end_date || ""].sort().at(-1);
  return { id: old?.id || "", due_date: from, end_date: end > from ? end : "" };
}

/** Řádek pohybu v Kapesném, nebo null, když tolik peněz dítě nemá. Vybírá se nejdřív z trezoru, stejně jako ve formuláři. */
export function pocketRow(a, moves, x) {
  if (!x.out) return { kind: "in", amount: a.bank_on ? x.amount : 0, stash: a.bank_on ? 0 : x.amount, note: x.note };
  const bal = balance(moves), st = Math.max(0, stashSum(moves)), all = roundCur(bal + st, a.currency);
  if (x.amount > all) return null;
  const take = x.amount === all ? r2(bal + st) : x.amount, s = Math.min(take, st);
  return { kind: "out", amount: -r2(take - s) || 0, stash: -s || 0, note: x.note };
}

/** Který termín opakovaného úkolu je hotový: nejbližší nesplněný od minulého týdne, nebo "" */
export function doneDay(it, today) {
  if (!isRepeat(it.repeat_rule)) return "";
  const skip = [...(it.skip_dates || []), ...(it.done_dates || [])];
  return nextOccurrence(it.repeat_rule, it.due_date, addDaysIso(today, -6), it.repeat_until || "", skip);
}

/** Kde v aplikaci se najdou uložené položky kalendáře: [{m: cal | task | shop, n}] */
export function placesOf(items) {
  const n = {};
  for (const i of items) { const m = i.type === "udalost" ? "cal" : !i.kind && isShopTitle(i.title) ? "shop" : "task"; n[m] = (n[m] || 0) + 1; }
  return ["cal", "task", "shop"].filter(m => n[m]).map(m => ({ m, n: n[m] }));
}

/** Názvy míst v aplikaci (klíče textů): řádek po přidání, odpověď v chatu */
export const PLACE_TITLE = { cal: "cal.title", task: "tasks.title", shop: "shop.title", days: "an.title", gifts: "gf.allIdeas", sick: "sick.event", docs: "hl.title", pocket: "pm.title",
  rc: "rc.title", sb: "sb.title", car: "car.title", kr: "kr.title", ex: "ex.title", wk: "tt.title", hb: "hb.title" };
/** Proč se něco nezapsalo: klíč textu, nebo „add.fail:<modul>“. t = překlad v aplikaci i na serveru */
export const blockedText = (k, t) => k.startsWith("add.fail:") ? t("add.fail", t(PLACE_TITLE[k.slice(9)])) : /^hb\.(have|tooMany):/.test(k) ? t(k.slice(0, k.indexOf(":")), k.slice(k.indexOf(":") + 1)) : k === "pm.low" ? t("pm.title") + ": " + t("pm.low") : t(k);
