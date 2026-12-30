// Hlídač termínů: doklady (24. 12. 2026) a zdraví (25. 12. 2026), zdarma pro všechny; tabulka family_docs,
// supabase/hlidac-terminu.sql a hlidac-zdravi.sql. U zdraví je valid_until termín, kolem kterého se má jít k lékaři.
// Sdílí ho aplikace (lib/aloiz-app.js) i server (lib/hlidac-server.ts). Bez textů, ty mají klíče hl.*.
// Až s předstihem vznikne obyčejný úkol, do té doby je termín jen v Hlídači.
import { addDaysIso, addMonthsIso } from "./car.js";

export const DOC_KINDS = ["id", "passport", "licence", "health", "other"];
/** Zdraví: praktik, zubař, gynekologie, očkování a jiné (s vlastním názvem). Jen se souhlasem (profiles.health_ok). */
export const HEALTH_KINDS = ["checkup", "dentist", "gyn", "vaccine", "care"];
export const isHealth = (d) => HEALTH_KINDS.includes(d.kind);
/** Domácnost (30. 12. 2026): pojištění, revize a servis. child_id je u nich ten, kdo to má na starosti. */
export const HOUSE_KINDS = ["insurance", "boiler", "chimney", "gas", "electric", "house"];
export const isHouse = (d) => HOUSE_KINDS.includes(d.kind);
/** Termíny, které se po splnění zapisují znovu (doklad má místo toho nové datum platnosti) */
export const isCycle = (d) => isHealth(d) || isHouse(d);
/** Druhy s vlastním názvem */
export const docNamed = (d) => ["other", "care", "house"].includes(d.kind);
/** Zdraví se připomíná měsíc předem, ať je čas se objednat */
export const HEALTH_REMIND_DEF = 1;
/** Kolik měsíců předem připomenout (0 = nepřipomínat) a výchozí hodnota */
export const DOC_REMIND = [1, 2, 3, 6, 0], DOC_REMIND_DEF = 2;
/** Občanka a pas: vyřízení trvá až 30 dní, proto se žádá o tolik dní dřív, než platnost skončí */
export const DOC_APPLY_DAYS = 30;

/** Do kdy zažádat o nový, nebo "" u dokladů, kde to nehlídáme */
export const docApplyBy = (d) => (d.kind === "id" || d.kind === "passport" ? addDaysIso(d.valid_until, -DOC_APPLY_DAYS) : "");
/** Od kdy má být úkol, nebo "" když se nemá připomínat */
export const docRemindFrom = (d) => (Number(d.remind_months) > 0 ? addMonthsIso(d.valid_until, -Number(d.remind_months)) : "");
/** Barva: bad = neplatí nebo je nejvyšší čas, warn = blíží se, ok = v pořádku */
export function docState(d, today) {
  if (isCycle(d)) return d.valid_until < today ? "bad" : today >= addMonthsIso(d.valid_until, -(Number(d.remind_months) || HEALTH_REMIND_DEF)) ? "warn" : "ok";
  if (d.valid_until < today || addDaysIso(today, DOC_APPLY_DAYS) >= d.valid_until) return "bad";
  return today >= addMonthsIso(d.valid_until, -(Number(d.remind_months) || DOC_REMIND_DEF)) ? "warn" : "ok";
}

/**
 * Úkol k dokladu, který má teď existovat: {date} = nejpozději do, nebo null.
 * V d.task je „id|platí do“: ke stejnému datu platnosti vzniká úkol jen jednou, takže splněný ani smazaný se nevrátí.
 */
export function docTask(d, today) {
  const from = docRemindFrom(d);
  if (!from || today < from) return null;
  const by = docApplyBy(d);
  return { date: by && by >= today ? by : d.valid_until };
}

/** Za jak dlouho znovu, v měsících; první je obvyklá volba. Podle vyhlášky 70/2012 Sb. (děti po dvou letech, zubař dětí dvakrát ročně). */
export function healthNext(d, adult) {
  if (d.kind === "checkup") return [24, 12];
  if (d.kind === "dentist") return adult ? [12, 6] : [6, 12];
  if (d.kind === "gyn") return [12, 6];
  if (d.kind === "vaccine") return [12, 60, 120];
  if (isHouse(d)) return d.kind === "gas" || d.kind === "electric" ? [36, 60, 12] : [12, 24, 6];
  return [6, 12];
}
/** Další termín vázaný na věk dítěte: {age, date}, nebo null (prohlídky 3–17 let po dvou, očkování v 5 a 10 letech) */
export function healthNextAge(d) {
  const a = Number(d.age) || 0;
  const step = d.kind === "checkup" && a >= 3 && a < 17 ? 2 : d.kind === "vaccine" && a === 5 ? 5 : 0;
  return step ? { age: a + step, date: addMonthsIso(d.valid_until, step * 12) } : null;
}
/** České termíny k návrhu. birth = „RRRR-MM“ u dítěte, prázdné u dospělého. on = předem zaškrtnuté. */
export function healthPlan(birth, today) {
  const soon = addMonthsIso(today, 1);
  if (!birth) return [{ kind: "checkup", age: 0, date: soon, on: true }, { kind: "dentist", age: 0, date: soon, on: true },
    { kind: "gyn", age: 0, date: soon, on: false }, { kind: "vaccine", age: 0, date: soon, on: false }];
  // Den narození neznáme: poslední den měsíce, aby dítě ten věk už mělo
  const at = (age) => addDaysIso(addMonthsIso(birth + "-01", age * 12 + 1), -1);
  const next = (kind, ages) => ages.map((age) => ({ kind, age, date: at(age), on: true })).filter((x) => x.date >= today).slice(0, 1);
  return [...next("checkup", [3, 5, 7, 9, 11, 13, 15, 17]), { kind: "dentist", age: 0, date: soon, on: true }, ...next("vaccine", [5, 10])];
}
export const docTaskId = (d) => String(d.task || "").split("|")[0];
export const docTaskMade = (d) => String(d.task || "").split("|")[1] === d.valid_until;
export const docTaskKey = (id, d) => id + "|" + d.valid_until;

/** Odpověď AI na fotku dokladu (tři řádky) → {kind, name, until}. Nic dalšího z fotky dál nejde. */
export function parseDoc(text) {
  const line = (k) => (String(text || "").match(new RegExp("^\\s*" + k + "\\s*:\\s*(.+)$", "im"))?.[1] || "").trim();
  const kind = line("druh").toLowerCase().replace(/[^a-z]/g, "");
  const day = line("platnost").match(/\d{4}-\d{2}-\d{2}/)?.[0] || "";
  const at = day ? new Date(day + "T00:00:00Z") : null;
  const real = at && Number.isFinite(at.getTime()) && at.toISOString().slice(0, 10) === day;
  // Jméno jen z písmen: kdyby sem model omylem dal číslo dokladu, nepustíme ho dál
  const name = line("jmeno");
  return { kind: DOC_KINDS.includes(kind) ? kind : "", name: /\d/.test(name) ? "" : name.replace(/^-$/, "").slice(0, 60), until: real && day >= "2000-01-01" && day < "2100-01-01" ? day : "" };
}

const plain = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const words = (s) => plain(s).split(/[^\p{L}]+/u).filter((w) => w.length > 1);
/** Komu z rodiny doklad patří podle jména na něm; když to není jasné, "" */
export function docOwner(name, members) {
  const on = words(name);
  if (!on.length) return "";
  const score = (m) => { const own = words(m.name); return own.length && own.every((w) => on.includes(w)) ? own.length + 1 : words(m.nicks).some((w) => on.includes(w)) ? 1 : 0; };
  const best = members.map((m) => [score(m), m.id]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]);
  return best.length && (best.length === 1 || best[0][0] > best[1][0]) ? best[0][1] : "";
}
