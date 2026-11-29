// Změna nebo zrušení už uložené položky podle nové zprávy („výlet se přesouvá na čtvrtek“).
// Pracuje s položkou ve tvaru aplikace: {id, childId, type, title, date, time, place, note, repeat, until, skip, parentId}.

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
  const one = old.repeat === "weekly" && found.occurrence ? found.occurrence : "";
  if (found.action === "cancel") {
    return one ? { patch: null, add: null, remove: false, skip: one } : { patch: null, add: null, remove: true, skip: "" };
  }
  const val = (k) => String(found[k] || "").trim();
  const fresh = {
    title: val("title") || old.title,
    date: found.date || old.date,
    time: found.time || old.time,
    place: val("place") || old.place,
    note: val("note") || old.note,
    childId: found.childId || old.childId,
  };
  if (one) {
    // Mění se jen jeden termín: ten se vynechá a vznikne samostatná položka s novými údaji
    return {
      patch: null, remove: false, skip: one,
      add: { ...fresh, type: old.type, repeat: "", until: "", parentId: old.parentId || "" },
    };
  }
  const patch = { ...fresh, until: old.repeat === "weekly" && found.until ? found.until : "" };
  return { patch, add: null, remove: false, skip: "" };
}

/** Krátký popis položky: název, den a čas (pro „Původně: …“) */
export function brief(it, fmtDate) {
  return [it.title, it.date ? fmtDate(it.date) : "", it.time || "", it.place || ""].filter(Boolean).join(", ");
}
