// Komu patří položka ze školního systému (EduPage, Bakaláři) podle propojení.
// Výchozí je člen, se kterým je účet propojený (zprávy se týkají třeba celé třídy).
// Když ale zpráva výslovně říká, pro koho to je („pro rodiče“, „celá rodina“, jméno člena), má to přednost.

const PARENTS = /(^|[^\p{L}])(rodi[čc]\p{L}*|z[áa]konn\p{L}* z[áa]stup\p{L}*|tat[íi]n(ci|k[ůu]|k[ůu]m|ky)|otc(i|[ůu]|ov[ée])|maminky|maminek|maminkám|matk(y|ám)|parents?|eltern|padres|rodzic\p{L}*)(?![\p{L}])|父母|家长|माता-पिता|अभिभावक/iu;
const FAMILY = /(^|[^\p{L}])(cel[áaée]\p{L}* rodin\p{L}*|s rodinou|rodinn[ýy] v[ýy]let|whole family|ganze familie|toda la familia|toute la famille|ca[łl][ąa] rodzin\p{L}*)(?![\p{L}])|全家|पूरा परिवार/iu;
const KIDS = /(^|[^\p{L}])(v[šs]echny d[ěe]ti|pro d[ěe]ti|all (the )?kids|all children)(?![\p{L}])/iu;

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
/** Je jméno (nebo přezdívka) člena ve zprávě? Porovnává začátek slova, ať projdou i skloňované tvary (Kubík, Kubíkovi). */
function named(text, kid) {
  const t = " " + norm(text).replace(/[^\p{L}]+/gu, " ") + " ";
  return [kid.name, ...String(kid.nicks || "").split(",")].map((n) => norm(n).trim()).filter((n) => n.length >= 3)
    .some((n) => t.includes(" " + n.slice(0, Math.max(3, n.length - 2))));
}

/** Co zpráva u položky výslovně říká: "family" | "parents" | "kids" | id člena | "" */
export function explicitWho(item, kids, link) {
  const text = [item.title, item.note].filter(Boolean).join(" ");
  if (FAMILY.test(text)) return "family";
  if (PARENTS.test(text)) return "parents";
  if (KIDS.test(text)) return "kids";
  const other = kids.find((k) => k.id !== link.id && k.id === item.childId && named(text, k));
  return other ? other.id : "";
}

/** Upraví přiřazení položky podle propojení. link = člen propojení ({id, adult}), kids = členové ({id, name, nicks, adult}). */
export function assignToLink(item, link, kids) {
  const many = (f) => kids.filter(f).length > 1;
  const adults = kids.filter((k) => k.adult);
  const ex = explicitWho(item, kids, link);
  if (ex === "family" && kids.length > 1) return Object.assign(item, { childId: "", forParents: true, forKids: true });
  // „Turnaj tatínků“: AI poznala konkrétního dospělého (tátu), ten zůstane
  if (ex === "parents" && !item.forParents && item.childId && item.childId !== link.id && adults.some((k) => k.id === item.childId))
    return Object.assign(item, { forKids: false });
  if (ex === "parents" && adults.length > 1) return Object.assign(item, { childId: link.adult ? "" : link.id, forParents: true, forKids: false });
  if (ex === "parents" && adults.length === 1) return Object.assign(item, { childId: adults[0].id, forParents: false, forKids: false });
  if (ex === "kids" && many((k) => !k.adult)) return Object.assign(item, { childId: "", forParents: false, forKids: true });
  if (ex && ex !== "family" && ex !== "parents" && ex !== "kids") return Object.assign(item, { childId: ex, forParents: false, forKids: false });
  // Propojení na dítě: co má zařídit rodič (zaplatit, podepsat…), zůstane „Rodiče · dítě“
  if (!link.adult && item.forParents && adults.length > 1) return Object.assign(item, { childId: link.id, forKids: false });
  return Object.assign(item, { childId: link.id, forParents: false, forKids: false });
}
