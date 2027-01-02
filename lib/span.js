// Konec akce („Do kdy“): vícedenní akce (výlet, škola v přírodě) a akce s časem konce.
// Čisté funkce bez databáze, používá je aplikace, kolize i kalendář (ICS).

/** Skutečné datum (30. 2. ne) a skutečný čas (25:99 ne). AI je občas vrátí. */
export const isDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T12:00:00Z")) && new Date(s + "T12:00:00Z").toISOString().slice(0, 10) === s;
export const isTime = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || "");
const pad = n => String(n).padStart(2, "0");
export function plusDays(d, n){ const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
/** Počet dní mezi dvěma daty (b − a). */
export const daysBetween = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);

/**
 * Uklidí konec akce: jen u událostí s datem, konec nesmí být před začátkem.
 * Vrací {endDate, endTime}. endDate je prázdné, když akce končí ve stejný den.
 * U úkolu endDate = date znamená lhůtu („Nejpozději do“), viz isBy.
 */
export function cleanEnd({ type = "udalost", date, time, endDate, endTime }){
  // Úkol „Nejpozději do“ (lhůta): konec = stejný den jako termín. Jinak úkol konec nemá.
  if (type !== "udalost") return { endDate: isDate(date) && endDate === date ? date : "", endTime: "" };
  if (!isDate(date)) return { endDate: "", endTime: "" };
  let ed = isDate(endDate) && endDate > date ? endDate : "";
  if (ed && daysBetween(date, ed) > 60) ed = ""; // nejspíš chyba, ne akce na dva měsíce
  let et = isTime(endTime) ? endTime : "";
  if (!ed && et && isTime(time) && et <= time) et = "";
  return { endDate: ed, endTime: et };
}

/** Kolik dní navíc akce trvá (0 = jednodenní). */
export const spanDays = (date, endDate) => isDate(date) && isDate(endDate) && endDate > date ? daysBetween(date, endDate) : 0;

/**
 * Konec akce pro kalendář, jako v ICS (DTEND je „první chvíle po akci“).
 * S časem začátku: {date, time} konce; bez času: celodenní, {date} = den po posledním dni, time "".
 */
export function eventEnd(date, time, endDate, endTime){
  const ed = isDate(endDate) && endDate > date ? endDate : date;
  if (!isTime(time)) return { date: plusDays(ed, 1), time: "" };
  if (isTime(endTime) && (ed > date || endTime > time)) return { date: ed, time: endTime };
  if (ed > date) return { date: plusDays(ed, 1), time: "00:00" };
  const [h, m] = time.split(":").map(Number); const t = h * 60 + m + 60;
  return t >= 1440 ? { date: plusDays(date, 1), time: pad(t / 60 % 24 | 0) + ":" + pad(t % 60) } : { date, time: pad(t / 60 | 0) + ":" + pad(t % 60) };
}

/** Řádky DTSTART a DTEND do ICS; tz = pásmo účtu (už ověřené přes safeTz). */
export function icsWhen(date, time, endDate, endTime, tz = "Europe/Prague"){
  const c = d => d.replace(/-/g, "");
  const end = eventEnd(date, time, endDate, endTime);
  if (!isTime(time)) return ["DTSTART;VALUE=DATE:" + c(date), "DTEND;VALUE=DATE:" + c(end.date)];
  return ["DTSTART;TZID=" + tz + ":" + c(date) + "T" + time.replace(":", "") + "00",
    "DTEND;TZID=" + tz + ":" + c(end.date) + "T" + end.time.replace(":", "") + "00"];
}

/** Úkol „Nejpozději do“: lhůta, ne konkrétní den. Uloženo jako end_date = due_date. Opakovaný úkol lhůtu nemá. */
export const isBy = it => !!it && it.type !== "udalost" && isDate(it.date) && it.endDate === it.date && (it.kind === "gift" || !(it.repeat && it.repeat !== "none"));
