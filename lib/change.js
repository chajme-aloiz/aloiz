// Změna nebo zrušení už uložené položky podle nové zprávy („výlet se přesouvá na čtvrtek“).
// Pracuje s položkou ve tvaru aplikace: {id, childId, type, title, date, time, endDate, endTime, place, note, repeat, until, skip, parentId}.
import { cleanEnd, plusDays, spanDays } from "./span.js";
import { isRepeat } from "./repeat.js";

/**
 * found: nová položka od AI s action "update" | "cancel", matchId a případně occurrence (jeden termín opakované akce)
 * old: uložená položka
 * Vrací {patch, add, remove, skip}:
 *  - patch: nové hodnoty pro uloženou položku (nebo null)
 *  - add: nová samostatná položka (přesun jednoho termínu opakované akce), bez id
 *  - remove: smazat uloženou položku
 *  - skip: datum, které se u opakované akce vynechá
 */
export function planChange(found, old) {
  const one = isRepeat(old.repeat) && found.occurrence ? found.occurrence : "";
  if (found.action === "cancel") {
    return one ? { patch: null, add: null, remove: false, skip: one } : { patch: null, add: null, remove: true, skip: "" };
  }
  const val = (k) => String(found[k] || "").trim();
  const date = found.date || old.date, time = found.time || old.time;
  // Konec akce: nový ze zprávy, jinak stejně dlouhá akce od nového začátku (výlet o týden později)
  const span = spanDays(old.date, old.endDate);
  const end = cleanEnd({ type: old.type, date, time,
    endDate: found.endDate || (span && date ? plusDays(date, span) : ""), endTime: found.endTime || old.endTime || "" });
  const fresh = {
    title: val("title") || old.title,
    date, time,
    endDate: end.endDate, endTime: end.endTime,
    place: val("place") || old.place,
    note: val("note") || old.note,
    // Pro koho: když AI ve zprávě poznala, pro koho to je (člen, Rodiče, Děti, Celá rodina), platí to. Jinak zůstane původní.
    ...(found.childId || found.forParents || found.forKids
      ? { childId: found.childId || "", forParents: !!found.forParents, forKids: !!found.forKids }
      : { childId: old.childId || "", forParents: !!old.forParents, forKids: !!old.forKids }),
  };
  if (one) {
    // Mění se jen jeden termín: ten se vynechá a vznikne samostatná položka s novými údaji
    return {
      patch: null, remove: false, skip: one,
      add: { ...fresh, type: old.type, repeat: "", until: "", parentId: old.parentId || "" },
    };
  }
  const patch = { ...fresh, until: isRepeat(old.repeat) && found.until ? found.until : "" };
  return { patch, add: null, remove: false, skip: "" };
}

/** Krátký popis položky: název, den a čas (pro „Původně: …“) */
export function brief(it, fmtDate) {
  const end = it.endDate && it.endDate !== it.date ? "– " + fmtDate(it.endDate) + (it.endTime ? " " + it.endTime : "") : it.endTime ? "– " + it.endTime : "";
  return [it.title, it.date ? fmtDate(it.date) : "", [it.time, end].filter(Boolean).join(" "), it.place || ""].filter(Boolean).join(", ");
}
