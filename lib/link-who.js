// Komu patří položka ze školního systému (EduPage, Bakaláři) podle propojení.
// O tom, pro koho položka je, rozhoduje AI (dostane pokyn: výchozí je člen propojení, Rodiče / Celá rodina /
// Děti / jiný člen jen když to zpráva výslovně říká). Tady se jen doplní člen propojení tam, kde AI nikoho neurčila.

/** item = položka od AI, link = člen propojení ({id, adult}), kids = členové ({id, adult}). */
export function assignToLink(item, link, kids) {
  if (item.forParents || item.forKids) {
    // Rodiče u propojení na dítě: „Rodiče · dítě“
    if (item.forParents && !item.forKids && !link.adult && !item.childId) item.childId = link.id;
    return item;
  }
  // Konkrétní člen, kterého AI ve zprávě poznala (např. „turnaj tatínků“ = táta), zůstane
  if (item.childId && item.childId !== link.id && (!link.adult || kids.some((k) => k.id === item.childId && k.adult))) return item;
  return Object.assign(item, { childId: link.id });
}
