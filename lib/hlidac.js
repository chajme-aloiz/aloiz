// Hlídač termínů, doklady (24. 12. 2026, zdarma pro všechny; tabulka family_docs, supabase/hlidac-terminu.sql).
// Sdílí ho aplikace (lib/aloiz-app.js) i server (lib/hlidac-server.ts). Bez textů, ty mají klíče hl.*.
// Až s předstihem vznikne obyčejný úkol, do té doby je termín jen v Hlídači.
import { addDaysIso, addMonthsIso } from "./car.js";

export const DOC_KINDS = ["id", "passport", "licence", "health", "other"];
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
