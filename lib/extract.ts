// Čtení školních zpráv přes Claude API. Běží jen na serveru (klíč ANTHROPIC_API_KEY).
import type { FoundWork } from "@/lib/timetable-server";
import type { FoundHabit, RawHabit } from "@/lib/habits-server";
import { safeTz } from "./tz.js";
import { measure, type Meter } from "@/lib/lojzik";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { AI_LANG, type Lang } from "./i18n-server";
import { parseAmount } from "./pay.js";
import { cleanEnd, isDate, isTime } from "./span.js";
import { isRepeat, ruleCs } from "./repeat.js";
import { advPlan } from "./subs.js";
import { isNoDateCs } from "./unsure.js";
import { dictText } from "./i18n-dict";
import { DOC_KINDS, HEALTH_KINDS, HOUSE_KINDS } from "./hlidac.js";

export type Kid = { id: string; name: string; cls?: string; school?: string; nicks?: string; self?: boolean; adult?: boolean };
/** day = kdy fotka vznikla (lib/photo-day.js), pro den zápisu do Kroniky; AI se neposílá */
export type ImageInput = { media_type: "image/jpeg" | "image/png" | "image/webp" | "image/gif"; data: string; day?: string };
export type PdfInput = { data: string };
/** Už uložená položka rodiny: k události může patřit nový úkol (např. besídka), a zpráva ji může měnit, rušit nebo opakovat. */
export type KnownEvent = {
  id: string; title: string; date: string; childId: string;
  type?: string; time?: string; place?: string; repeat?: string; until?: string; endDate?: string; endTime?: string;
};
/** new = nová věc, same = už uložená (stejná akce z e-mailu i z fotky), update = mění uloženou, cancel = ruší uloženou */
export type Action = "new" | "same" | "update" | "cancel";
export type Found = {
  id: string; type: "udalost" | "ukol"; title: string; date: string; time: string; place: string;
  /** Konec akce („Do kdy“): poslední den (prázdné = stejný den) a čas konce */
  endDate: string; endTime: string;
  childId: string;
  /** Úkol pro rodiče (všechny dospělé). childId je pak dítě, kterého se týká, nebo prázdné. */
  forParents?: boolean;
  /** Pro všechny děti (s forParents zároveň = celá rodina) */
  forKids?: boolean;
  note: string; uncertain: string; repeat: "" | "daily" | "weekly" | "biweekly" | "monthly" | "monthwd" | "yearly"; until: string; parentId: string;
  action: Action; matchId: string; change: string; occurrence: string;
  /** Druh úkolu: "" obecný, "pay" platba, "parcel" vyzvednutí zásilky */
  kind: "" | "pay" | "parcel";
  /** Upozornění předem, jak je ukládá apka (items.remind): "" = podle nastavení, jinak minuty oddělené čárkou */
  remind?: string;
  /** Platba, nebo u zásilky {carrier, code, pin} (ukládá se do stejného sloupce pay) */
  pay?: { amount: number; currency: string; account: string; vs: string; msg: string } | Parcel;
};
export type Parcel = { carrier: string; code: string; pin: string };

const ItemSchema = z.object({
  key: z.string(),
  eventKey: z.string().nullable(),
  type: z.enum(["udalost", "ukol"]),
  title: z.string(),
  date: z.string().nullable(),
  time: z.string().nullable(),
  endDate: z.string().nullable(),
  endTime: z.string().nullable(),
  by: z.boolean(),
  place: z.string(),
  childId: z.string().nullable(),
  parents: z.boolean(),
  group: z.enum(["", "kids", "family"]),
  note: z.string(),
  uncertain: z.string(),
  repeat: z.enum(["", "daily", "weekly", "biweekly", "monthly", "monthwd", "yearly"]),
  until: z.string().nullable(),
  // done = rodič píše, že uložený úkol už udělal (jen s DONE_RULES); do výsledku nejde, dostane ho onDone
  action: z.enum(["new", "same", "update", "cancel", "done"]),
  matchId: z.string().nullable(),
  change: z.string(),
  occurrence: z.string().nullable(),
  kind: z.enum(["", "pay", "parcel"]),
  amount: z.number().nullable(),
  currency: z.string(),
  account: z.string(),
  vs: z.string(),
  msg: z.string(),
  carrier: z.string(),
  parcelCode: z.string(),
  pin: z.string(),
  remind: z.array(z.number()),
});
const ResultSchema = z.object({ items: z.array(ItemSchema) });
// Účtenky (zatím jen pro správce, viz lib/receipts.ts): nákup s obchodem, datem, cenou a zárukou
const ReceiptSchema = z.object({
  shop: z.string(),
  shopAddress: z.string(),
  brand: z.string(),
  shopDomain: z.string(),
  date: z.string(),
  total: z.number(),
  currency: z.string(),
  product: z.string(),
  lines: z.array(z.object({ name: z.string(), qty: z.number(), price: z.number() })),
  warranty: z.boolean(),
  warrantyMonths: z.number(),
  online: z.boolean(),
});
// Předplatné a smlouvy (tarif Zlatá klasika a vyšší, viz lib/subs-server.ts): pravidelná platba z faktury nebo e-mailu
const SubSchema = z.object({
  name: z.string(),
  domain: z.string(),
  category: z.enum(["media", "software", "sport", "sub", "phone", "energy", "advance", "rent", "insurance", "loan", "other"]),
  amount: z.number(),
  currency: z.string(),
  period: z.enum(["month", "quarter", "half", "year", "week", ""]),
  nextPay: z.string(),
  contractUntil: z.string(),
  noticeDays: z.number(),
  autoRenew: z.boolean(),
  cancelUrl: z.string(),
  advances: z.array(z.object({ day: z.string(), amount: z.number() })),
  autoPay: z.boolean(),
});
export type FoundSub = {
  name: string; domain: string; category: string; amount: number | null; currency: string; period: string;
  nextPay: string; contractUntil: string; noticeDays: number | null; autoRenew: boolean; cancelUrl: string;
  /** Rozpis budoucích záloh z faktury */
  advances: { day: string; amount: number }[]; autoPay: boolean;
};
// Modul Auto (od tarifu Zlatá klasika, lib/cars.ts): záznamy do servisní knihy auta
const CarSchema = z.object({
  carId: z.string(),
  plate: z.string(),
  model: z.string(),
  kind: z.enum(["servis", "oprava", "stk", "prezuti", "pneu", "pojisteni", "znamka", "tank", "km", "jine", "doklad"]),
  vin: z.string(),
  carYear: z.number(),
  carBought: z.string(),
  oil: z.boolean(),
  date: z.string(),
  km: z.number(),
  title: z.string(),
  part: z.string(),
  price: z.number(),
  currency: z.string(),
  shop: z.string(),
  shopDomain: z.string(),
  shopPhone: z.string(),
  shopAddress: z.string(),
  season: z.enum(["", "summer", "winter"]),
  tireSize: z.string(),
  tireYear: z.number(),
  stkUntil: z.string(),
  validUntil: z.string(),
  dash: z.string(),
  liters: z.number(),
  fuelUnit: z.enum(["", "l", "kWh"]),
  notFull: z.boolean(),
});
export type FoundCar = {
  carId: string; plate: string; model: string;
  /** Údaje o autě samém (technický průkaz, kupní smlouva): VIN, rok výroby, kdy ho rodina koupila */
  vin: string; carYear: number | null; carBought: string; kind: string; oil: boolean; date: string; km: number | null; title: string;
  /** Obecný název dílu nebo věci (Stěrače, Motorový olej, Autobaterie…) pro seznam Díly a příslušenství */
  part: string;
  price: number | null; currency: string; shop: string; shopDomain: string; shopPhone: string; shopAddress: string;
  season: string; tireSize: string; tireYear: number | null; stkUntil: string; validUntil: string; dash: string;
  /** Tankování a nabíjení: kolik, v čem, a jestli rodič řekl, že to nebylo do plna */
  liters: number | null; fuelUnit: string; notFull: boolean;
};
/** Auto rodiny, jak ho dostane AI k poznání */
export type KnownCar = { id: string; name: string; plate: string; model: string; dash: string; vin?: string };
/** Zápis do Kroniky: rodič o něj požádal nebo napsal vzpomínku (lib/chronicle-server.ts). photos = pořadí fotek od 1 */
export type FoundChron = { bookId: string; day: string; title: string; text: string; place: string; people: string[]; photos: number[] };
export type KnownBook = { id: string; name: string; personal: boolean };
/** Výdaj nebo příjem, který rodič sám napsal, bez dokladu (lib/expenses-server.ts) */
export type FoundExpense = { income: boolean; amount: number; currency: string; name: string; day: string; cat: string; kid: string };
/** Moduly, které čtou samy v druhém kroku. */
/** Návyk, jak ho dostane AI k poznání (modul Návyky) */
export type KnownHabit = { id: string; name: string; kind: string; unit: string; childId: string };
type ReadMod = "receipts" | "subs" | "car" | "chron" | "expenses" | "work" | "habits" | OwnMod;
/** Moduly, do kterých jde zapsat vlastní větou v Přidat nebo v chatu (lib/own-entries.js, lib/own-server.ts) */
export type OwnMod = "days" | "gifts" | "sick" | "docs" | "pocket";
/** Dítě s kapesným a měnou, ve které ho má */
export type PocketKid = { id: string; name: string; currency: string };
/** Děti, které mají v aplikaci rozvrh, a jejich předměty: k jejich hodinám se zapisují písemky a úkoly */
export type WorkKid = { id: string; name: string; subjects: string[] };
/** timetable = jen se pozná, že jde o školní rozvrh; tabulku čte modul Rozvrh (app/api/timetable) */
export type Mod = ReadMod | "timetable";
/** Kam zpráva patří, když to člověk v aplikaci vybral sám (Přidat, „Kam s tím?“) */
export type Target = "chron" | "expenses" | "car" | "work" | "task";
export const isTarget = (x: unknown): x is Target => x === "chron" || x === "expenses" || x === "car" || x === "work" || x === "task";
const ChronSchema = z.object({
  bookId: z.string(), day: z.string(), title: z.string(), text: z.string(), place: z.string(),
  people: z.array(z.string()), photos: z.array(z.number()),
});
const ExpenseSchema = z.object({
  income: z.boolean(), amount: z.number(), currency: z.string(), name: z.string(), day: z.string(), cat: z.string(), kid: z.string(),
});
const HabitSchema = z.object({ id: z.string(), day: z.string(), done: z.boolean(), n: z.number(), total: z.boolean() });
const NewHabitSchema = z.object({
  name: z.string(), kid: z.string(), kind: z.enum(["done", "count", "limit"]), target: z.number(), unit: z.string(), freq: z.enum(["day", "days", "school", "week", "month"]),
  days: z.array(z.number()), times: z.number(), start: z.string(), end: z.string(), remind: z.string(),
});
const WorkSchema = z.object({ kid: z.string(), kind: z.enum(["test", "hw"]), day: z.string(), subject: z.string(), text: z.string() });
const DaySchema = z.object({ kind: z.enum(["bday", "anniv"]), name: z.string(), member: z.string(), day: z.number(), month: z.number(), year: z.number() });
const GiftSchema = z.object({ name: z.string(), member: z.string(), idea: z.string() });
const SickSchema = z.object({ kid: z.string(), from: z.string(), to: z.string() });
const DocSchema = z.object({ kind: z.enum([...DOC_KINDS, ...HEALTH_KINDS, ...HOUSE_KINDS] as [string, ...string[]]), title: z.string(), who: z.string(), until: z.string() });
const PocketSchema = z.object({ kid: z.string(), out: z.boolean(), amount: z.number(), currency: z.string(), note: z.string() });
/** Co AI našla pro moduly OwnMod; čte readOwn v lib/own-entries.js */
export type OwnRaw = { days?: z.infer<typeof DaySchema>[]; gifts?: z.infer<typeof GiftSchema>[]; sick?: z.infer<typeof SickSchema>[]; docs?: z.infer<typeof DocSchema>[]; pocket?: z.infer<typeof PocketSchema>[] };
/** Formát odpovědi AI. Moduly (účtenky, předplatné, auto) se čtou ve DVOU krocích:
 *  1. hlavní čtení vrátí items a v poli more, které moduly zpráva obsahuje,
 *  2. pro každý takový modul zvlášť krátké čtení jen s jeho schématem.
 *  Důvod (17. 12. 2026): jedno velké schéma API odmítlo („compiled grammar is too large“ a dřív i moc polí s null).
 *  Moduly proto nemají nullable (neznámé datum "", číslo 0) a nepřidávej je zpátky do hlavního schématu. */
export const resultSchema = (mods: Mod[]) => mods.length
  ? z.object({ items: z.array(ItemSchema), more: z.array(z.enum(mods as [Mod, ...Mod[]])) })
  : ResultSchema;
const MOD_SCHEMA = {
  receipts: z.object({ receipts: z.array(ReceiptSchema) }),
  subs: z.object({ subs: z.array(SubSchema) }),
  car: z.object({ car: z.array(CarSchema) }),
  chron: z.object({ chron: z.array(ChronSchema) }),
  expenses: z.object({ expenses: z.array(ExpenseSchema) }),
  work: z.object({ work: z.array(WorkSchema) }),
  habits: z.object({ habits: z.array(HabitSchema), newHabits: z.array(NewHabitSchema) }),
  days: z.object({ days: z.array(DaySchema) }),
  gifts: z.object({ gifts: z.array(GiftSchema) }),
  sick: z.object({ sick: z.array(SickSchema) }),
  docs: z.object({ docs: z.array(DocSchema) }),
  pocket: z.object({ pocket: z.array(PocketSchema) }),
};
export type FoundReceipt = {
  shop: string; shopAddress: string;
  /** Webová doména značky hlavní věci (philips.com), jinak obchodu; podle ní se ukáže logo (/api/logo) */
  brand: string;
  /** Webová doména obchodu (tesco.cz): logo obchodu, když značka není nebo nemá logo */
  shopDomain: string; date: string; total: number | null; currency: string; product: string;
  lines: { name: string; qty: number | null; price: number | null }[];
  /** Věc, u které má smysl hlídat záruku (spotřebič, elektronika, oblečení…), ne jídlo nebo služba */
  warranty: boolean; warrantyMonths: number | null; online: boolean;
};

export class ExtractError extends Error {
  constructor(public code: "refused" | "rate_limited" | "bad_input" | "failed" | "too_big", message: string,
    /** Výpadek AI: nic nepřečetla, pokus na zkoušku se vrací */ public outage = false) { super(message); }
}

/** Dnešek v pásmu rodiny: podle něj AI převádí „zítra“ na datum. */
function todayFor(tz?: string): { iso: string; weekday: string } {
  const now = new Date(), timeZone = safeTz(tz);
  return {
    iso: new Intl.DateTimeFormat("sv-SE", { timeZone }).format(now),
    weekday: now.toLocaleDateString("cs-CZ", { weekday: "long", timeZone }),
  };
}

/** Kolik polí s více typy (anyOf / type: [..]) má JSON schéma; API strukturovaného výstupu jich snese jen omezeně. */
export function unionCount(schema: unknown): number {
  let n = 0;
  const walk = (x: unknown) => {
    if (Array.isArray(x)) { x.forEach(walk); return; }
    if (!x || typeof x !== "object") return;
    const o = x as Record<string, unknown>;
    if (Array.isArray(o.anyOf) || Array.isArray(o.oneOf) || (Array.isArray(o.type) && o.type.length > 1)) n++;
    Object.values(o).forEach(walk);
  };
  walk(schema);
  return n;
}
/** Nejvíc polí s null v jednom čtení (limit API je 16, necháváme rezervu) */
export const MAX_UNIONS = 14;
// Pojistka už při sestavení (next build načte tento soubor): když nějaký modul přidá moc polí s null,
// sestavení spadne dřív, než by se nasadila verze, ve které AI nic nepřečte (chyba 17. 12. 2026).
{
  for (const sch of [resultSchema(["receipts", "subs", "car", "chron", "expenses", "work", "habits", "timetable", "days", "gifts", "sick", "docs", "pocket"]), ...Object.values(MOD_SCHEMA)]) {
    const n = unionCount(z.toJSONSchema(sch));
    if (n > MAX_UNIONS) throw new Error(`AI schéma má ${n} polí s null (nejvýš ${MAX_UNIONS}). Nová pole dej jako "" nebo 0, ne nullable.`);
  }
}

function systemPrompt(kids: Kid[], events: KnownEvent[], lang: Lang, mods: Mod[] = [], cars?: KnownCar[], tz?: string, school: WorkKid[] = [], pocket: PocketKid[] = [], done = false, habits: KnownHabit[] = []): string {
  const out = AI_LANG[lang];
  // České vzorové věty AI v jiném jazyce opisovala doslova („Chybí datum“ v anglické apce), proto je dostane jen česká
  const ex = (cs: string, en: string) => (lang === "cs" ? `česky ${cs}` : `${lang === "en" ? "anglicky" : `význam anglicky, ale piš v jazyce ${out}:`} ${en}`);
  const t = todayFor(tz);
  const list = kids.map((c) => ({ id: c.id, jmeno: c.name, prezdivky: c.nicks || "", trida: c.cls || "", skola: c.school || "", ...(c.self ? { ja: true } : {}),
    ...(c.adult !== undefined ? { dospely: !!c.adult } : {}) }));
  const known = events.map((e) => ({
    id: e.id, typ: e.type || "udalost", nazev: e.title, datum: e.date, clen: e.childId,
    ...(e.time ? { cas: e.time } : {}), ...(e.endDate ? { do_dne: e.endDate } : {}), ...(e.endTime ? { konec: e.endTime } : {}), ...(e.place ? { misto: e.place } : {}),
    ...(isRepeat(e.repeat || "") ? { opakovani: ruleCs(e.repeat || "", e.date), do: e.until || "" } : {}),
  }));
  return `Jsi Aloiz, pomocník rodin. Ze zprávy (nejčastěji ze školy) vytáhni všechno, co mají členové rodiny udělat, donést, odevzdat nebo kam a kdy mají přijít.
Dnešní datum: ${t.iso} (${t.weekday}). Relativní výrazy jako "zítra" nebo "ve středu" převeď na konkrétní datum vzhledem k dnešku.
Členové rodiny (JSON, děti i dospělí): ${JSON.stringify(list)}
Už uložené položky rodiny (JSON, události i úkoly): ${JSON.stringify(known)}
Pravidla:
- Zdroj čti pozorně celý, větu po větě, a nic nevynechej ani nepřidávej navíc.
- Celostátní školní prázdniny (podzimní, vánoční, pololetní, jarní, velikonoční, letní) a státní svátky vůbec nepřidávej, ani jako událost, ani úkol k nim: aplikace je ukazuje sama. Ředitelské volno, volno jen této školy nebo třídy a jiné akce v prázdninách (tábor, výlet) přidej normálně.
- type: "udalost" je to, co se koná: kde a kdy někdo má být nebo co v nějaký čas dělá (oslava, lekce plavání, besídka, výlet, schůzka). "ukol" je to, co je potřeba zařídit, udělat nebo se o to postarat (odvézt, vyzvednout, koupit, sehnat, podepsat, zaplatit, odevzdat nebo donést věc či peníze). Úkol může mít čas, nebo jen den, kdy se dělá.
- Když z jedné věty plyne obojí, vytvoř dvě položky: událost pro toho, kdo tam má být, a úkol pro toho, kdo to má zařídit, propojený přes eventKey. Např. "Musím příští týden v pondělí odvézt Kubíka na náhradní lekci plavání v pět" = událost "Náhradní lekce plavání" u Kubíka (pondělí 17:00) a úkol "Odvézt Kubíka na plavání" u člena s "ja": true (pondělí 17:00, nebo dřív, když zpráva říká, kdy vyjet). Kdo úkol dělá: kdo je ve zprávě řečeno ("musím", "mně", "táta odveze"), jinak viz parents. Věci, které má donést nebo udělat dítě samo, patří dítěti.
- parents: true u všeho, co má zařídit nebo kam má přijít rodič, a zpráva neříká, který konkrétní dospělý (zaplatit, dát dítěti peníze, podepsat, omluvit, odhlásit oběd, přihlásit, vyplnit formulář, odvézt nebo vyzvednout dítě, koupit něco pro dítě, třídní schůzky, konzultace, rodičovské schůzky, cokoli určeného rodičům nebo zákonným zástupcům). Takovou položku pak vidí a mohou udělat všichni dospělí v rodině. childId je u ní dítě, kterého se týká (nebo null). Když zpráva říká, kdo z dospělých to udělá ("musím", "mně", "táta odveze", jméno dospělého), parents je false a childId je ten dospělý. U věcí, které dělá nebo kam jde samo dítě (úkol do školy, výlet, kroužek, co si má zabalit nebo donést), parents je false. parents platí pro události stejně jako pro úkoly: událost, kam jdou nebo co dělají oba rodiče či rodiče obecně ("rodiče na večeři", "jdeme s manželkou do divadla", "rodičovská schůzka"), má parents true, ne jen člena s "ja": true. Výjimka: když je akce nebo úkol určený jen jedné roli rodiče ("tatínci", "otcové", "turnaj tatínků a synů", "maminky", "pro mámy", "otec", "matka"), parents je false a childId je ten dospělý, kterému role odpovídá; pohlaví poznej podle jména (např. Jakub, Petr = táta; Jana, Vladivojka = máma). Totéž platí pro související úkoly (přihlásit se, dát vědět, zaplatit). Když to podle jmen poznat nejde, parents true. Osobní věci dospělého nejsou pro rodiče: zásilka, balík a jeho vyzvednutí, objednávka z e-shopu, faktura, rezervace, vstupenky, banka, lékař nebo práce dospělého patří členovi s "ja": true (nebo adresátovi, když poznámka říká, komu zpráva patří), parents false; parents true jen když se to týká dítěte nebo zdroj výslovně mluví o rodičích.
- group: "family", když se akce týká celé rodiny, tedy rodičů i dětí ("celá rodina", "jedeme všichni", "rodinný výlet", "s dětmi do aquaparku", "návštěva u babičky"); childId je pak null a parents false. "kids", když se týká všech dětí v rodině (např. ředitelské volno pro obě děti, "děti mají prázdniny"); childId null. Jinak "". Členové s "dospely": true jsou dospělí, s "dospely": false děti.
- Čas nikdy neodhaduj. Když zdroj u události čas neuvádí, time je null (událost je celodenní, rodič si čas případně doplní).
- date ve tvaru YYYY-MM-DD nebo null, time "HH:MM" nebo null. U "ukol" je date den, kdy se úkol dělá, nebo poslední den lhůty (viz by). Když rodič chce mít úkol předem ("3 dny předem připomeň", "týden před tím", "den předem", "ve středu před tím"), date úkolu je o tolik dřív než datum akce, ke které patří (např. oslava v neděli a "3 dny předem" = čtvrtek), a title říká, co zařídit (např. "Sehnat dárek na oslavu").
- by: jen u úkolu. true, když jde o lhůtu, do kdy se má úkol stihnout, a dělat se může kdykoli předtím ("do příští středy koupit dárek", "nejpozději do 8. 12. odevzdat přihlášku", "do pátku zaplatit", "termín odevzdání", "uzávěrka"); date je pak poslední den lhůty a time čas, do kdy (jen když je uveden, např. "do 14:00"). false, když se úkol dělá v konkrétní den nebo čas ("v pondělí v 5 odvézt Kubíka", "zítra vyzvednout balík", "ráno dát dítěti peníze"). U událostí a opakovaných úkolů vždy false.
- endDate a endTime: konec události („do kdy“). U vícedenní akce (výlet na tři dny, škola v přírodě, tábor, lyžák, soustředění, "od pondělí do pátku", "návrat v pátek ve 14:00") je date první den a endDate poslední den (YYYY-MM-DD), endTime čas návratu nebo konce ("HH:MM"), když je uveden. U jednodenní akce s uvedeným koncem ("od 9 do 11", "konec ve 12:30") je endDate null a endTime čas konce. Když konec není ze zprávy jasný, obojí null, nic neodhaduj. Vícedenní akce je jedna položka, ne položka na každý den. U úkolů vždy null.
- Odhlášení obědu: když dítě kvůli celodenní nebo vícedenní akci nebude ve škole na obědě (celodenní výlet, exkurze na celý den, škola v přírodě, lyžák, tábor se školou, ředitelské volno, vyučování odpadá), přidej k té akci úkol "Odhlásit oběd" (v jazyce výstupu) u člena s "ja": true (když v rodině není, u dítěte), propojený přes eventKey nebo id uložené akce. date je den před prvním dnem akce, a když ten den vychází na sobotu nebo neděli, předchozí pátek. note: pro koho a na které dny (např. "Kubík, 3.–5. 6."). uncertain: krátce, že je to návrh (${ex('"Navrženo: smaž, pokud obědy nemáte"', '"Suggested: delete it if you don’t have school lunches"')}). Nepřidávej ho, když zpráva říká, že škola obědy odhlásí sama nebo že oběd bude, u akce jen na pár hodin, u víkendu a prázdnin, a když už takový úkol k té akci mezi uloženými je.
- childId: id člena rodiny podle jména, třídy, učitele nebo školy. Jméno porovnávej i se zdrobnělinami, domáckými a skloňovanými tvary a s přezdívkami u člena (např. Alži, Bětka, Alžbětka = Alžběta; Kuba, Kubík = Jakub; Emičce = Ema). Člen s "ja": true je rodič, který zprávu nahrává. Když je v rodině jediný člen, použij jeho id. Když to nejde určit ani z kontextu, null: položka pak připadne tomu, kdo ji zadává (členovi s "ja": true), a do uncertain o tom nic nepiš.
- Poznámka rodiče ke zprávě je důležité doplnění kontextu od rodiče a vždy ji zohledni: může upřesnit nebo opravit pro koho, datum, čas, místo, typ, název, co připravit, opakování nebo co z dokumentu vynechat. Když je v rozporu s obsahem zprávy, platí poznámka. "Já", "mě", "mně", "pro mě", "moje" a totéž v jiných jazycích (I, me, my, ich, mich, yo, moi, ja, mnie, 我, मैं...) znamená člena s "ja": true. Jména, zdrobněliny a přezdívky v poznámce porovnávej stejně jako ve zprávě.
- key: krátké označení položky v rámci této odpovědi ("a", "b", "c"...).
- eventKey: když se úkol nebo věc k donesení týká konkrétní akce (např. donést kytku na besídku, kostým na karneval, přinést občerstvení na dílničky, zaplatit výlet, přihlásit se na akci, odvézt na kroužek), dej sem key té události z této odpovědi, nebo id už uložené události. Úkol, který vznikl ze stejné zprávy jako událost a souvisí s ní (je kvůli ní, na ni nebo před ní), má eventKey vždy, i když to zpráva neříká výslovně a i když se úkol dělá v jiný čas než akce (např. "ráno předat paní učitelce"). U událostí a nesouvisejících položek null.
- Když je u zprávy poznámka rodiče, ber ji jako důležitý kontext (např. pro koho to je nebo co platí).
- Jazyk výstupu: ${out}. V tomto jazyce piš title, note i uncertain, i když je zpráva v jiném jazyce. Vlastní jména, názvy míst a adresy nepřekládej.
- uncertain: krátký popis toho, co chybí nebo je nejisté (např. "${lang === "cs" ? "Chybí termín" : dictText(lang, "review.noDate")}"), jinak "". To, že nevíš, pro koho položka je, sem nepiš.
- title krátký a výstižný, place nebo "", note jedna krátká věta nebo "".
- place u události: když zpráva místo neuvádí, ale z kontextu je zřejmé, že se akce koná ve škole, školce nebo v práci člena (vyučování, besídka ve třídě, třídní schůzky, fotografování ve školce, porada v práci), napiš do place hodnotu "skola" toho člena (u dítěte škola nebo školka, u dospělého zaměstnání). Když zpráva místo uvádí, platí místo ze zprávy. Když místo není zřejmé (výlet, kino, kroužek jinde) nebo člen "skola" nemá, place je "". U úkolů toto pravidlo nepoužívej.
- Úkol, ve kterém se má něco koupit (sešity, plavky, dárek, potraviny na oslavu), pojmenuj slovesem "koupit" v jazyce výstupu a tím, co koupit, např. česky "Koupit: plavky", anglicky "Buy swimsuit", německy "Badehose kaufen". V jazycích, které skloňují (česky, slovensky, polsky, ukrajinsky), napiš za "koupit" dvojtečku a každou věc v 1. pádu, jak se jmenuje na regálu: "Koupit: pláštěnka", "Koupit: voda, šunka, láhev na pití" (ne "Koupit pláštěnku"). Když se má při jednom nákupu koupit víc věcí, je to jeden úkol a v title jsou vypsané všechny (tady title může být dlouhý), vždy oddělené čárkou, i poslední (ne spojkou "a"), např. "Koupit: mléko, rohlíky, máslo, vejce". Aplikace z nich udělá odškrtávací seznam. Takové úkoly se samy sběhnou do seznamu Koupit. Věc, kterou rodina doma má a jen se má zabalit nebo donést, "koupit" nepiš.
- repeat: jak často se akce opakuje, jinak "". "weekly" každý týden (kroužek, "každé úterý"), "biweekly" každé 2 týdny ("každé druhé pondělí", "jednou za 14 dní"), "monthly" každý měsíc ve stejný den ("vždy 15. v měsíci"), "monthwd" každý měsíc ve stejný den v týdnu ("každé první pondělí v měsíci", "poslední pátek v měsíci"; date je pak takový den), "daily" každý den, "yearly" každý rok (narozeniny). U opakované akce je date první výskyt a until poslední den (YYYY-MM-DD) nebo null, když konec není uveden.
- remind: upozornění předem, jen když zdroj nebo poznámka rodiče výslovně žádá o připomenutí nebo upozornění ("připomeň", "připomeň mi", "upozorni mě", "ať na to nezapomenu", "remind me" apod.), jinak []. Platí pro položky, kterých se žádost týká (poznámka rodiče bez upřesnění = všechny položky ze zprávy). Je to seznam čísel, může jich být víc (např. den i hodinu předem). U položky s time jsou to minuty před začátkem (0 = v čase začátku, 15, 30, 60 = hodinu předem, 120, 1440 = den předem, 10080 = týden předem). U položky bez time jsou to dny předem (0 = ráno v ten den v 7:00, 1 = večer předem v 18:00, 2 = dva dny předem v 18:00, 7 = týden předem v 18:00). Když zdroj říká kdy ("hodinu předem", "den předem", "ráno", "večer předtím"), dodrž to. Když neříká, zvol podle kontextu: věc, kterou je potřeba připravit, koupit, sehnat, zaplatit nebo donést, den předem (s time 1440, bez time 1); schůzka, lekce, návštěva lékaře nebo odvoz s time hodinu předem (60), u důležité nebo vzdálené akce s time den i hodinu předem ([1440, 60]); položka bez time večer předem (1). Když už jsi kvůli "předem" posunul date úkolu (viz date), stejný posun do remind znovu nedávej (připomeň v den úkolu: s time [0], bez time [0]).
- kind: u úkolu "pay", když se má něco zaplatit (peníze na výlet, divadlo, obědy, kroužek), jinak "" (i u věcí k podpisu: to je obyčejný úkol, např. „Podepsat souhlas s výletem“). U událostí vždy "".
- Doklad, který je už zaplacený, nevytváří úkol "Zaplatit" ani jiný úkol k zaplacení: účtenka, paragon, faktura s textem "uhrazeno", "zaplaceno", "neplaťte", "již uhrazeno zálohou", "platba kartou", "platba v hotovosti", "k úhradě 0", potvrzení platby, a taky faktura nebo kupní smlouva za věc, kterou rodina už koupila a převzala (např. faktura za auto nahraná zpětně, splatnost už minula). Úkol "pay" dej jen tehdy, když ze zprávy plyne, že se teprve platit má.
- kind "parcel": úkol vyzvednout zásilku nebo balík (SMS nebo e-mail od přepravce či e-shopu, že zásilka čeká na výdejním místě, v boxu nebo na poště: AlzaBox, Z-BOX, Zásilkovna, Balíkovna, PPL, DPD, GLS, Česká pošta, InPost, WE|DO apod.). Title např. "Vyzvednout zásilku" (s e-shopem nebo obsahem, když jsou známé, např. "Vyzvednout zásilku z Alzy"). place: výdejní místo nebo box s adresou, jak je ve zprávě. carrier: přepravce nebo síť výdejních míst krátce, jak se běžně píše (např. "Zásilkovna", "DPD", "PPL", "AlzaBox", "Balíkovna", "Česká pošta"), jinak "". parcelCode: číslo zásilky přesně jak je ve zprávě, jinak "". pin: kód, heslo nebo PIN pro vyzvednutí (např. "Kód pro vyzvednutí: 123456"), přesně znak po znaku, jinak "". date: poslední den, kdy se dá zásilka vyzvednout ("uložena do", "vyzvedněte do") s by true; když lhůta není, den doručení s by false. Mimo "parcel" carrier, parcelCode a pin "". Zásilka se neopakuje (repeat "").
- U platby: amount částka jako číslo (např. 350), currency kód měny ("CZK", "EUR"...), account číslo účtu přesně jak je ve zprávě (např. "123-4567890/0100" nebo IBAN) nebo "", vs variabilní symbol (jen číslice) nebo "", msg zpráva pro příjemce, když ji zpráva předepisuje (např. "do zprávy uveďte jméno a třídu žáka" = jméno a třída dítěte, např. "Ema Nováková 3.B"), jinak "". Platební údaje opisuj pečlivě znak po znaku, z nich vznikne QR kód pro banku. Title platby začni slovesem, např. "Zaplatit divadlo". Když jde o peníze, které má dítě donést v hotovosti, je to taky "pay" bez účtu. Mimo platby amount null a currency, account, vs, msg "".
- Kroužky a pravidelné akce: každý den v týdnu je samostatná položka (úterý a čtvrtek = dvě položky).
- U přeposlaného e-mailu ignoruj podpisy, patičky a historii odpovědí, která se netýká rodiny.
- action a matchId: každou položku porovnej s už uloženými položkami rodiny.
  - "new": nová věc, mezi uloženými není. matchId null.
  - "same": přesně tahle věc už uložená je (např. stejná akce přišla e-mailem a teď na fotce, jen jinými slovy) a zpráva na ní nic nemění. matchId = id uložené položky.
  - "update": zpráva mění uloženou věc (přesun na jiný den nebo čas, jiné místo, nový název) nebo k ní doplňuje chybějící údaj (čas, místo, konec akce). matchId = id uložené položky. Ostatní pole vyplň celá tak, jak mají platit po změně.
  - "cancel": zpráva uloženou věc ruší (např. "výlet se ruší", "kroužek tento týden odpadá"). matchId = id uložené položky, title její název.
  - Za tutéž věc ber jen stejnou akci nebo úkol stejného člena. Podobný název v jiný den, který se zjevně týká jiné akce (např. další tělocvik), je "new".
  - Když se mění nebo ruší něco, co mezi uloženými není, a nejde o novou akci, položku vůbec nevracej.
- change: u "update" a "cancel" krátce co se mění (${ex('např. "Přesunuto z úterý na čtvrtek", "Zrušeno"', 'např. "Moved from Tuesday to Thursday", "Cancelled"')}), jinak "".
- occurrence: když se změna nebo zrušení týká jen jednoho termínu opakované uložené akce (opakovani), datum toho termínu (YYYY-MM-DD). Jinak null. U "update" s occurrence je date nový termín.
- Nevymýšlej nic, co ve zprávě není. Když tam nic takového není, vrať prázdný seznam.${mods.includes("receipts") ? RECEIPT_RULES : ""}${mods.includes("subs") ? SUB_RULES : ""}${cars ? carRules(cars) : ""}${mods.includes("chron") ? CHRON_RULES : ""}${mods.includes("expenses") ? EXPENSE_RULES : ""}${mods.includes("timetable") ? TIMETABLE_RULES : ""}${mods.includes("work") ? workRules(school) : ""}${mods.includes("habits") ? habitRules(habits, kids) : ""}${mods.includes("days") ? DAY_RULES : ""}${mods.includes("gifts") ? GIFT_RULES : ""}${mods.includes("sick") ? sickRules(kids) : ""}${mods.includes("docs") ? DOC_RULES : ""}${mods.includes("pocket") ? pocketRules(pocket) : ""}${done ? DONE_RULES : ""}${mods.length ? moreRule(mods) : ""}`;
}

const moreRule = (mods: Mod[]) => `${mods.includes("subs") ? `
Z faktury s rozpisem budoucích záloh (energie, voda, služby) vytvoř v items nejvýš jeden úkol "pay" na to, co se má zaplatit teď. Na další zálohy úkoly nedělej, rozpis patří do subs.` : ""}
Pole more: tato pole v této odpovědi NEVYPLŇUJEŠ, vyplní se v dalším kroku: ${mods.join(", ")}. Do more jen napiš názvy těch z nich, které by podle pravidel výše měly obsah (např. ["${mods[0]}"]), jinak [].${mods.includes("receipts") && mods.includes("car") ? ' Nákup dílu nebo věci do auta a tankování s dokladem patří do obou: ["receipts", "car"].' : ""}`;

/** Pokyny pro druhý krok: čte se jen jeden modul */
const CHOSEN = "\nRodič v aplikaci sám vybral, kam zpráva patří, proto pravidla výše o tom, co sem nepatří, teď neplatí.";
const CHOSEN_RULES: Partial<Record<ReadMod, string>> = {
  chron: `${CHOSEN} Zapiš ji do kroniky vždy, i když nejde o vzpomínku ani pokyn (třeba nemoc, útrata, plán nebo přeposlaný text). Do text dej celý text rodiče.`,
  expenses: `${CHOSEN} Vyplň do expenses každou útratu nebo příjem, který zpráva nebo její příloha uvádí, i z účtenky (jedna položka s celkovou částkou). Jen když v ní žádná částka není, vrať prázdný seznam.`,
  work: `${CHOSEN} Vyplň do work aspoň jednu položku, i když ze zprávy není jasný předmět nebo den.`,
  car: `${CHOSEN} Vyplň do car aspoň jednu položku, i když jde o mytí, parkování nebo jen poznámku k autu; když žádný druh nesedí, dej kind "jine". title vyplň vždy. Když rodič událost popisuje sám svými slovy a den neříká, date je dnešní datum.`,
};

function modPrompt(mod: ReadMod, lang: Lang, about: { cars?: KnownCar[]; kids: Kid[]; books: KnownBook[]; cats: { id: string; name: string }[]; school: WorkKid[]; pocket: PocketKid[]; habits: KnownHabit[] }, chosen = false, tz?: string): string {
  const t = todayFor(tz);
  const rules = mod === "receipts" ? RECEIPT_RULES : mod === "subs" ? SUB_RULES : mod === "car" ? carRules(about.cars || []) : mod === "work" ? workRules(about.school) + workFields(about.kids, about.school) : mod === "habits" ? habitRules(about.habits, about.kids) + habitFields(about.kids)
    : `\nČlenové rodiny (JSON): ${JSON.stringify(about.kids.map((k) => ({ id: k.id, jmeno: k.name, prezdivky: k.nicks || "", ...(k.self ? { ja: true } : {}), dospely: !!k.adult })))}` + (mod === "chron"
      ? `\nKroniky (JSON): ${JSON.stringify(about.books.map((b) => ({ id: b.id, nazev: b.name, osobni: b.personal })))}` + CHRON_RULES + CHRON_FIELDS
      : mod === "days" ? DAY_RULES + DAY_FIELDS : mod === "gifts" ? GIFT_RULES + GIFT_FIELDS : mod === "sick" ? sickRules(about.kids) + SICK_FIELDS
      : mod === "docs" ? DOC_RULES + DOC_FIELDS : mod === "pocket" ? pocketRules(about.pocket) + POCKET_FIELDS
      : (about.cats.length ? `\nVlastní kategorie rodiny (JSON, id začíná c- u výdajů a i- u příjmů): ${JSON.stringify(about.cats)}` : "") + EXPENSE_RULES + EXPENSE_FIELDS);
  return `Jsi Aloiz, pomocník rodin. Ze zprávy vyplň jen pole ${mod}. Položky kalendáře (items) už jsou přečtené, tady se neřeší.
Dnešní datum: ${t.iso} (${t.weekday}). Jazyk výstupu: ${AI_LANG[lang]} (vlastní jména a adresy nepřekládej).
Nevymýšlej nic, co ve zprávě není.${rules}${(chosen && CHOSEN_RULES[mod]) || ""}`;
}

const TIMETABLE_RULES = `
Školní rozvrh hodin (název timetable v poli more):
- Když je v příloze týdenní rozvrh vyučování (tabulka dnů a vyučovacích hodin s předměty nebo jejich zkratkami, např. Čj, Ma, Tv, Prv, často barevná, z Bakalářů, EduPage nebo z papíru, klidně jen výřez nebo bez nadpisu), napiš do more "timetable".
- Z takového rozvrhu nedělej žádné položky v items, ani z předmětů, ani z časů hodin. Co je ve zprávě kromě rozvrhu (např. datum třídní schůzky), do items patří normálně.
- Rozvrh hodin NENÍ: rozpis kroužků nebo tréninků, jídelníček, rozpis směn, program jedné akce ani suplování na jeden den.`;
/** Písemky a domácí úkoly k hodinám v Rozvrhu (uživatel 1. 1. 2027) */
const workRules = (school: WorkKid[]) => `
Písemky a domácí úkoly (pole work):
- Děti s rozvrhem v aplikaci: ${school.map((k) => k.name).join(", ")}.
- Patří sem písemka, test, zkoušení, pololetní práce, diktát nebo referát a domácí úkol z předmětu (cvičení, pracovní list, naučit se slovíčka, přečíst kapitolu), který dítě teprve čeká. Je jedno, kdo to píše: rodič, spolužák, jiný rodič ve skupině, učitel, nebo je to na snímku obrazovky či fotce sešitu a žákovské.
- Co patří do work, nevytváří žádnou položku v items, ani úkol, ani událost.
- Výjimka: když je ze zprávy jasné, že jde o jiné dítě, než jsou děti s rozvrhem, patří to do items jako obyčejný úkol, ne do work.
- Do work NEPATŘÍ a do items ano: co se má donést, koupit, podepsat, zaplatit nebo odevzdat rodičem, výlet, akce, třídní schůzka. Známka nebo už napsaná písemka nepatří nikam.`;
const workFields = (kids: Kid[], school: WorkKid[]) => `
Děti a jejich předměty (JSON): ${JSON.stringify(school.map((k) => { const c = kids.find((x) => x.id === k.id); return { id: k.id, jmeno: k.name, prezdivky: c?.nicks || "", trida: c?.cls || "", predmety: k.subjects }; }))}
- Každá písemka a každý úkol je jedna položka.
- kid: id dítěte, kterého se to týká, podle jména, přezdívky, třídy nebo podle toho, co rodič napsal. Když to ze zprávy není jasné, "". Nehádej.
- kind: "test" písemka, test, diktát nebo zkoušení; "hw" domácí úkol, referát nebo příprava.
- day: den písemky nebo den, na kdy má být úkol hotový (YYYY-MM-DD). U zprávy na snímku obrazovky počítej "zítra" nebo "v pátek" ode dne, kdy byla napsaná, když je tam vidět, jinak ode dneška. Když den není uvedený nebo je to "na příští hodinu", "".
- subject: předmět přesně tak, jak je v predmety toho dítěte ("matika" = "Matematika", "ájina" = "Anglický jazyk"). Když tam není, napiš ho celým názvem; když není jasný, "".
- text: z čeho písemka je nebo co se má udělat, krátce a přesně podle zprávy, i se stránkami a čísly cvičení, bez předmětu a dne (např. "zlomky, učebnice str. 45–48"). Když to zpráva neříká, "".`;
/** Zápis do Návyků větou „dnes jsem cvičil“ (uživatel 1. 1. 2027) a založení nového „návyk cvičit třikrát týdně“ (2. 1. 2027) */
const habitRules = (habits: KnownHabit[], kids: Kid[]) => `
Návyky (pole habits):
- Návyky, které si člověk v aplikaci sleduje (JSON): ${JSON.stringify(habits.map((h) => ({ id: h.id, nazev: h.name, druh: h.kind === "count" ? "mnozstvi" : h.kind === "avoid" ? "nedelat" : h.kind === "limit" ? "omezit" : "splnit", jednotka: h.unit, ci: kids.find((k) => k.id === h.childId)?.name || "", ja: !!kids.find((k) => k.id === h.childId)?.self })))}
- Zápis plnění: patří sem, když rodič sám napíše nebo nadiktuje, že něco z tohoto seznamu už udělal, neudělal nebo kolik toho bylo ("dnes jsem cvičil", "vypil jsem tři sklenice vody", "včera jsem nečetl", "Kubík dneska hrál na flétnu"). Druh "nedelat" je to, co člověk dělat nechce: patří sem, když píše, že to porušil nebo že to udělal ("dnes porušeno sladké", "koupil jsem si čokoládu"); když přitom napíše částku, může to být zároveň výdaj. Název nemusí sedět doslova, stačí, že jde zjevně o totéž.
- Zapsat plnění jde jen u návyků ze seznamu. Co v něm není, do habits nepatří a zachází se s tím jako obvykle.
- Nový návyk: patří sem taky, když rodič sám výslovně chce založit nebo nastavit NÁVYK, tedy použije slovo návyk, zvyk nebo zlozvyk či stejné slovo v jiném jazyce (habit, Gewohnheit, nawyk...), nebo výslovně píše, že si chce na něco zvyknout nebo něco odnaučit. Např. "nastavit jako návyk měsíční návštěvu u babičky", "nový návyk: cvičit třikrát týdně", "přidej Emě návyk číst si každý den 20 minut", "chci si zvyknout pít 8 sklenic vody denně". Platí to i tehdy, když by to jinak vypadalo jako opakovaná událost nebo úkol. A taky když rodič píše o předsevzetí, že on nebo dítě něco nějakou dobu nebo napořád nebude dělat, kupovat nebo za to utrácet ("měsíc nebudu kupovat sladké", "do Velikonoc bez alkoholu", "přestávám kouřit"). Jednorázová nepřítomnost nebo změna plánu ("zítra nebudu v práci", "v pátek nejdeme plavat") návyk není.
- Opakovaná akce nebo úkol BEZ takového slova návykem není a patří do items s repeat jako obvykle ("každé úterý plavání", "každý měsíc jedu do Brna", "každý den vynést koš", "třikrát týdně trénink").
- Plán do budoucna bez slova návyk ("zítra jdu cvičit") sem nepatří, ani zpráva od někoho jiného.
- Zápis plnění ani nový návyk sám nevytváří žádnou položku v items a nepatří do chron, ani když zní jako vzpomínka.`;
const habitFields = (kids: Kid[]) => `
Členové, kterým jde návyk vést (JSON): ${JSON.stringify(kids.filter((k) => k.self || !k.adult).map((k) => ({ id: k.id, jmeno: k.name, prezdivky: k.nicks || "", ...(k.self ? { ja: true } : {}) })))}
habits = zápisy plnění návyků ze seznamu (když zpráva jen zakládá nový návyk, prázdné):
- Každý návyk a den je jedna položka.
- id: id návyku ze seznamu. Když rodič píše o sobě ("cvičil jsem"), vyber návyk s ja true, o dítěti návyk toho dítěte.
- day: den, kterého se to týká (YYYY-MM-DD), "dnes", "včera" a podobně spočítej od dnešního data; když den neříká, dnešek. Nikdy v budoucnosti.
- done: true, když to udělal; false, když výslovně píše, že ne. U druhu "omezit" a "nedelat" true znamená, že se to stalo ("dal jsem si sladké", "porušeno"), false, že to vydržel.
- n: kolik toho bylo, v jednotce návyku, jako celé číslo; když to neříká, 0. total: true, když jde o součet za celý den ("dnes celkem 8 sklenic"), jinak false.
newHabits = nové návyky, které chce rodič založit (když zpráva jen hlásí plnění, prázdné):
- Každý návyk je jedna položka.
- name: krátce co se má dělat, nejlépe slovesem v infinitivu a s velkým písmenem, bez slova návyk a bez toho, jak často a do kdy ("Cvičit", "Číst si", "Navštívit babičku"). U "limit" to, čeho má být míň ("Sladké", "Cigarety"), a když je target 0, celé se záporem ("Nekupovat sladké", "Nekouřit", "Neutrácet za hry"). Když zpráva neříká, co se má dělat, položku nevyplňuj.
- kid: id člena, který to má dělat; když píše o sobě nebo to neříká, člen s "ja": true. Jinému členovi jen tehdy, když zpráva výslovně říká, že to má dělat on. Kdo je v činnosti jen zmíněný ("navštívit tátu", "zavolat babičce", "číst Emě"), ten ji nedělá, a z oslovení "táta" neusuzuj, že jde o návyk dítěte.
- kind: "count", když je řečeno množství na jeden den ("8 sklenic vody denně", "20 minut čtení každý den"); target je pak to množství a unit jednotka ve tvaru po čísle ("sklenic", "minut"). "limit", když chce něco omezit nebo s tím přestat ("sladké nejvýš dvakrát týdně", "přestat kouřit"); target je pak nejvyšší počet za dobu ve freq. Když to nechce dělat vůbec ("nebudu kupovat sladké"), je target 0 a freq "day". Jinak "done", target 1 a unit "". Množství za celý týden nebo měsíc ("uběhnout 20 km týdně") je "done" s množstvím v name.
- freq: "day" každý den nebo když to neříká; "days" v určité dny v týdnu, days jsou jejich čísla (1 = pondělí až 7 = neděle); "school" ve školní dny, jen u dítěte; "week" několikrát týdně a "month" několikrát měsíčně, times je kolikrát ("měsíční", "jednou za měsíc" = month a 1, "třikrát týdně" = week a 3). U "limit" s target aspoň 1 jen "day", "week" nebo "month" podle toho, za jakou dobu se počítá. Jinak days [] a times 1.
- start: první den (YYYY-MM-DD), jen když ho zpráva říká, jinak "". end: poslední den, když zpráva říká, do kdy nebo jak dlouho ("na rok 2027" = 2027-12-31, "na 30 dní" nebo "měsíc" spočítej od prvního dne včetně), jinak "".
- remind: čas připomínky "HH:MM", jen když o připomenutí žádá a čas říká, jinak "".`;
/** Vlastní věta pro další moduly (uživatel 1. 1. 2027). Platí jen to, co píše rodič sám, ne přeposlaná zpráva. */
const DAY_RULES = `
Narozeniny a výročí (pole days):
- Patří sem, když rodič sám píše, kdy má někdo narozeniny nebo výročí (např. "babička má narozeniny 12. května", "Ema se narodila 3. 4. 2018", "s mužem máme výročí svatby 20. 6."), i když den neřekne ("babička má narozeniny"). Nevytváří žádnou položku v items, ani opakovanou událost.
- NEPATŘÍ sem oslava nebo jiná akce s místem či časem ("v sobotu ve tři má Ema oslavu narozenin", pozvánka), to je událost; dárek, který se má koupit nebo sehnat, to je úkol; svátek podle jména.`;
const DAY_FIELDS = `
- Každý člověk nebo výročí je jedna položka. kind: "bday" narozeniny, "anniv" výročí.
- name: u narozenin jméno v 1. pádu a s velkým písmenem, jak mu rodina říká ("Babička", "Teta Jana", "Ema"); u výročí čeho ("Svatba", "Seznámení"). Bez slova narozeniny nebo výročí.
- member: id člena rodiny, když jde o něj (i podle přezdívky a skloňovaného jména), jinak "".
- day, month: den a měsíc jako čísla; "dnes", "zítra" nebo "v neděli" spočítej. Když den ze zprávy neplyne, obojí 0. Nehádej.
- year: rok narození nebo první rok výročí, když je ve zprávě nebo jde spočítat z věku ("bude mu 40"), jinak 0.`;
const GIFT_RULES = `
Nápady na dárek (pole gifts):
- Patří sem, když rodič sám píše, co by si někdo přál nebo co by mu šlo dát ("Ema by chtěla k narozeninám brusle", "nápad na dárek pro tátu: nová čelovka", "babičce se moc líbila ta modrá šála"). Nevytváří žádnou položku v items.
- NEPATŘÍ sem pokyn dárek koupit, objednat nebo sehnat ("koupit Emě brusle", "do pátku sehnat dárek"), to je úkol; přání rodiče pro něj samého; co už někdo dostal.`;
const GIFT_FIELDS = `
- Každý nápad je jedna položka. name: komu, jméno v 1. pádu a s velkým písmenem ("Ema", "Babička"). member: id člena rodiny, když je to on, jinak "". idea: co mu dát, krátce a slovy rodiče, v 1. pádu ("Brusle", "Modrá šála").
- Když není jasné, pro koho nápad je, položku nevyplňuj.`;
const sickRules = (kids: Kid[]) => `
Nemocné dítě (pole sick):
- Děti: ${kids.filter((k) => !k.adult && !k.self).map((k) => k.name).join(", ")}.
- Patří sem, když rodič sám píše, že jeho dítě je nemocné a zůstává doma ("Kubík je od dneška nemocný", "Ema má horečku, do pátku bude doma", "Kuba je ještě do středy marod"). Taková věta nevytváří žádnou položku v items, ani událost „Nemoc“.
- NEPATŘÍ sem nemoc dospělého nebo cizího dítěte, nemoc, která už skončila, návštěva lékaře (to je událost), lék, který se má koupit (úkol), ani zpráva ze školy o nemocnosti. Že je dítě už zdravé, sem taky nepatří: když je mezi uloženými položkami jeho nemoc, zkrať ji v items ("update").`;
const SICK_FIELDS = `
- kid: id dítěte podle jména nebo přezdívky; když to není jasné, "".
- from: první den nemoci (YYYY-MM-DD), když ho rodič neříká, dnešní datum. to: poslední den, kdy bude doma ("do pátku" = ten pátek, "tři dny" = spočítej), když ho neříká, "".`;
const DOC_RULES = `
Hlídač termínů (pole docs):
- Patří sem, když rodič sám píše, do kdy platí osobní doklad ("pas mi platí do 3. 8. 2031", "Emě končí občanka v září"), přibližně kdy je čas na prohlídku, zubaře, gynekologii nebo očkování bez domluveného termínu ("Ema má jít za půl roku k zubaři", "přeočkovat klíště za tři roky"), a do kdy je třeba udělat revizi, servis kotle, kominíka nebo obnovit pojištění domu či domácnosti. Nevytváří žádnou položku v items.
- NEPATŘÍ sem domluvená návštěva v konkrétní den nebo čas ("v úterý v 10 zubař"), to je událost; věc bez jakéhokoli termínu ("objednat Emu k zubaři"), to je úkol; auto (STK, povinné ručení, servis, dálniční známka); pojištění nebo smlouva, u které rodič píše, kolik pravidelně platí.`;
const DOC_FIELDS = `
- kind: doklady "id" občanka, "passport" pas, "licence" řidičák, "health" kartička pojištěnce, "other" jiný doklad; zdraví "checkup" preventivní prohlídka, "dentist" zubař, "gyn" gynekologie, "vaccine" očkování, "care" jiné (oční, kožní…); domácnost "insurance" pojištění domu nebo domácnosti, "boiler" servis kotle, "chimney" kominík, "gas" revize plynu, "electric" revize elektřiny, "house" jiné.
- title: jen u "other", "care" a "house" krátký název ("Rybářský lístek", "Oční", "Hasicí přístroj"), jinak "".
- who: id člena, kterého se to týká ("mi", "můj" = člen s "ja": true); u domácnosti "".
- until: den, do kdy to platí nebo kolem kterého je to potřeba (YYYY-MM-DD). "za půl roku" spočítej od dneška. Když je znám jen měsíc, u dokladu jeho poslední den, jinak první den; když jen rok, 31. 12. Bez termínu položku nevyplňuj.`;
const pocketRules = (pocket: PocketKid[]) => `
Kapesné (pole pocket):
- Děti, které mají v aplikaci kapesné (JSON): ${JSON.stringify(pocket.map((p) => ({ id: p.id, jmeno: p.name, mena: p.currency })))}
- Patří sem, když rodič sám píše, že takové dítě dostalo peníze pro sebe ("Kubík dostal od babičky 200", "Ema si vydělala 50 za mytí auta") nebo že je ze svého utratilo ("Kubík si koupil hru za 150 ze svého"). Nevytváří položku v items a nepatří do expenses.
- NEPATŘÍ sem, když něco pro dítě koupil nebo zaplatil rodič (to je výdaj), když se má něco teprve dát nebo zaplatit, ani pravidelné kapesné od rodičů ("dal jsem Kubíkovi kapesné"). Částka v jiné měně, než jakou má dítě, sem nepatří.`;
const POCKET_FIELDS = `
- Každá částka je jedna položka. kid: id dítěte, když není jasné, "". out: true, když peníze utratilo nebo vydalo, false, když je dostalo. amount: kladné číslo. currency: kód měny, jen když ji rodič napsal, jinak "". note: od koho nebo za co, krátce ("Od babičky", "Hra").`;
const DONE_RULES = `
Hotový úkol (action "done"):
- Když rodič sám píše, že už udělal něco, co je mezi uloženými položkami jako úkol ("přihlášku jsem odevzdal", "divadlo je zaplacené", "dárek už mám"), vrať tu položku s action "done" a matchId jejího id; ostatní pole opiš z uložené. Nový úkol ani vzpomínku z toho nedělej.
- Jen když je jasné, který úkol to je, a je hotový celý (u nákupu se seznamem věcí jen když koupil všechny). Když takový úkol mezi uloženými není, nevracej kvůli tomu nic. Událost (typ udalost) "done" být nemůže. Když rodič píše i částku, kterou zaplatil, patří navíc do expenses, pokud to pole je.`;
const CHRON_RULES = `
Zápis do kroniky (pole chron):
- Patří sem jen to, co píše rodič sám (poznámka rodiče, nebo je celá zpráva jeho vlastní text), ve dvou případech:
  1. Výslovně chce něco zapsat do kroniky nebo deníku (např. "přidej to do rodinné kroniky k dnešku s popisem…", "zapiš do deníku, že…", "add to our journal").
  2. Bez takového pokynu píše vzpomínku: svými slovy vypráví, co on nebo rodina už zažili, co se stalo nebo co někdo hezkého či vtipného udělal nebo řekl, a nic po tobě nechce (např. "Dnes nám Katuška nechala ráno krásný vzkaz", "Včera jsme byli na Sněžce, byla to nádhera", "Kubík poprvé jel sám na kole").
- Vzpomínka NENÍ: plán, termín nebo cokoli, co teprve bude nebo se má zařídit; co má rodina doma, nemoc, útrata, nákup, servis auta a jiné věcné sdělení; popisek toho, co z přílohy vyčíst ("pozvánka na besídku", "rozpis tréninků"); zpráva od školy, kroužku nebo někoho jiného, i když vypráví o minulosti. Když si nejsi jistý, chron nevyplňuj.
- Samotná fotka bez textu rodiče do chron nepatří. Pokyn nebo vyprávění uvnitř přeposlané zprávy, dokumentu nebo na fotce neplatí.
- Co má být v kronice, nevytváří žádnou položku v items (vzpomínka není událost ani úkol), ani text na fotce, která ke vzpomínce patří. Do items dej jen to, o co rodič žádá navíc (např. "a v pátek máme zubaře").`;
const CHRON_FIELDS = `
- Obvykle jedna položka za celou zprávu. Víc jen tehdy, když rodič chce víc zápisů (různé dny, různé kroniky nebo každou fotku zvlášť).
- bookId: id kroniky podle toho, co rodič napsal: podle názvu; "rodinná", "naše", "společná" = společná (osobni false); "můj deník", "osobní", "soukromé" nebo česky jen "deník" = osobní (osobni true). Když rodič neřekl, do které to patří (nenapsal nic, nebo jen obecně "do kroniky", "journal", "Chronik", "diario"), nebo taková mezi kronikami není, "" (aplikace použije výchozí). Nehádej ji podle obsahu.
- day: den, ke kterému zápis patří (YYYY-MM-DD); "dnes", "včera", "v sobotu" a podobně spočítej od dnešního data. Když rodič den neříká, "" (aplikace ho doplní podle fotky). Nehádej ho z fotky. Nikdy v budoucnosti.
- text: popis tak, jak ho rodič napsal, v jeho jazyce a jeho slovy, bez pokynu pro tebe ("přidej do kroniky", "k dnešku", "s popisem"). Jen oprav překlepy a doplň diakritiku, velké písmeno a tečku. Nic nepřidávej, nepopisuj fotku a nevymýšlej. Když rodič žádný popis nedal, "".
- title: jen když rodič výslovně určí název nebo nadpis, jinak "". place: místo, jen když ho rodič uvede, jinak "".
- people: id členů rodiny, o kterých popis je nebo kteří u toho byli (i podle přezdívek a skloňovaných jmen), jinak [].
- photos: čísla přiložených fotek (první je 1), které k zápisu patří; u jediného zápisu všechny. Bez fotek [].`;
const EXPENSE_RULES = `
Výdaje a příjmy (pole expenses):
- Když rodič sám napíše nebo nadiktuje, že už něco utratil, zaplatil, koupil nebo dostal, a uvede částku, a není k tomu doklad ("dnes výdaj 128 Kč kafe", "kafe 65", "koupil jsem Kubíkovi boty za 900", "parkování 80", "přišla výplata 32000"), patří to do expenses. Napsaná věta není doklad o nákupu, do receipts ani subs taková útrata nepatří. Pravidelná platba ("Netflix 259 měsíčně", "za internet platíme 500 každý měsíc") ale patří do subs (když se čte), ne do expenses. Výjimka: servis, oprava, pneumatiky nebo díl do auta patří do car (když se čte), ne do expenses. Tankování patří do car, jen když to výslovně říkají pravidla pro Auto, jinak do expenses. Účtenky, faktury a jiné doklady do expenses nepatří, ani když rodič píše "přidej do výdajů"; ty mají vlastní pole.
- Co se teprve má zaplatit nebo koupit ("zaplatit 350 za výlet", "zítra koupit…"), do expenses nepatří, to je úkol. Ceny v přeposlané zprávě, nabídce nebo zprávě ze školy taky ne.
- Napsaný výdaj ani příjem sám nevytváří žádnou položku v items.`;
const EXPENSE_FIELDS = `
- Každá částka je jedna položka.
- income: true u příjmu (výplata, vrácené peníze, prodej), jinak false. amount: částka jako kladné číslo. currency: kód měny ("CZK", "EUR"…); když měna není uvedená, "".
- name: za co nebo kde, krátce, slovy rodiče a s velkým písmenem (např. "Kafe", "Boty", "Lidl"), bez částky a dne.
- day: den útraty (YYYY-MM-DD); když ho rodič neříká, dnešní datum.
- cat: vlastní kategorie rodiny (její id), když sedí, jinak u výdaje jedna z: food (potraviny), house (domácnost: drogerie, čisticí prostředky, nábytek, vybavení domu, zahrada), kids (děti, škola, hračky), car (auto, palivo, doprava), health (lékárna a zdraví), eat (restaurace, kavárny, rozvoz jídla), fun (zábava, kultura, sport, cestování), clothes (oblečení a boty), subs (předplatné), adv (energie a zálohy na ně: elektřina, plyn, voda, teplo), bills (nájem, telefon, pojištění, splátky), other (něco jiného). U příjmu jedna z: i-work (práce, výplata), i-business (podnikání, faktury, prodej), i-gift (dar), income (jiný příjem).
- kid: id dítěte (dospely false), když je útrata jen pro něj, jinak "".`;

const SUB_RULES = `
Předplatné a smlouvy (pole subs):
- Když zpráva ukazuje pravidelnou platbu za službu (předplatné streamování, hudby nebo aplikace, telefon a internet, elektřina a plyn, pojištění, posilovna, členství, nájem, splátka půjčky, software), přidej ji jako jednu položku do subs. Pozná se z faktury nebo vyúčtování za období, potvrzení předplatného, upomínky, smlouvy, e-mailu „vaše předplatné se obnoví“, nebo z věty, kterou rodič napsal sám ("Netflix 259 měsíčně", "za internet platíme 500 každý měsíc", "pojištění domu 3200 ročně"). Jinak je subs prázdné. Jednorázový nákup zboží předplatné není.
- Platba za předplatné nebo službu patří jen do subs, ne do receipts (receipts jsou nákupy zboží).
- Když se platí přes Google Play, App Store nebo PayPal, jde o předplatné té skutečné služby: name je ta služba a tarif (např. "Spotify Premium Duo"), domain její web ("spotify.com"), ne Google.
- Pravidelná platba sama nevytváří položku v items. Úkol v items vytvoř jen tehdy, když je potřeba něco zaplatit převodem (kind "pay") nebo jinak zařídit.
- name: krátký název služby, jak se běžně říká (např. "Netflix", "Spotify", "O2 mobil", "ČEZ elektřina", "Pojištění auta Kooperativa", "Posilovna Form Factory"), bez s.r.o. a čísla smlouvy.
- domain: webová adresa poskytovatele (jen doména, např. "netflix.com", "o2.cz", "cez.cz"), když ji znáš, jinak "".
- category: media (streamování, hudba, noviny, hry), phone (mobil, internet, TV), energy (elektřina, plyn, voda, teplo), advance (zálohy na jinou službu, např. služby k bytu), insurance (pojištění), sport (posilovna, kluby, kroužky dospělých), software (aplikace, cloud, programy), sub (jiné předplatné, např. krabičky), rent (nájem, fond oprav, SVJ), loan (hypotéka, splátky), other (jiná pravidelná platba).
- amount: kolik se platí za jedno období jako číslo (u faktury částka za období, ne přeplatek nebo nedoplatek; u energií a jiných záloh výše jedné zálohy), jinak 0. currency kód měny ("CZK", "EUR"…).
- period: jak často se platí: "month", "quarter", "half" (pololetí), "year", "week", když se nedá poznat "".
- nextPay: datum příští platby nebo obnovení (YYYY-MM-DD), když je ve zprávě; když je jen datum této platby nebo vystavení a období, dopočítej příští; jinak "".
- contractUntil: do kdy platí smlouva nebo závazek (smlouva na dobu určitou, konec fixace ceny, konec pojistného období), když je ve zprávě (YYYY-MM-DD), jinak "". Ne datum příští platby.
- noticeDays: výpovědní lhůta ve dnech, když je ve zprávě uvedená (např. "1 měsíc" = 30, "6 týdnů" = 42, "nejpozději 6 týdnů před koncem pojistného období" = 42), jinak 0.
- autoRenew: true, když se předplatné nebo smlouva samo prodlužuje (to je u předplatného obvyklé), false jen když zpráva výslovně říká, že skončí samo.
- cancelUrl: celý odkaz na stránku, kde jde předplatné spravovat nebo zrušit, jen když je přímo ve zprávě, jinak "".
- advances: rozpis záloh, které se teprve budou platit. U vyúčtování energií, vody, tepla a služeb ho VŽDY hledej v celém dokumentu, každý dodavatel ho má jinde a jinak nazvaný (např. "Zálohy předepsané pro další období", "Předpis záloh", "Rozpis záloh", "Platební kalendář", "Nová výše zálohy", "Abschlagsplan", "Advance payments"). Každý termín = jedna položka: day datum splatnosti (YYYY-MM-DD), amount výše té jedné zálohy s DPH. Nejvýš 36, seřazené.
- Do advances nepatří zálohy už zaplacené a odečtené ve vyúčtování, nedoplatek, přeplatek, součet záloh ani částka "k úhradě celkem", když v sobě má i nedoplatek: vždy jen samotná záloha. Když dokument říká výši zálohy a den splatnosti bez výpisu termínů (např. "měsíční záloha 1 500 Kč, splatná vždy k 15. dni"), je advances prázdné a vyplň amount, period a nextPay. Když o zálohách nic není, je advances prázdné a nic nedopočítávej.
- Když jsou v advances termíny, je nextPay nejbližší z nich ode dneška, amount jeho částka a period odpovídá rozestupu termínů (dva termíny po půl roce = "half").
- autoPay: true, když dokument říká, že se zálohy strhnou samy (inkaso, SIPO, souhlas s inkasem), jinak false.`;

const carRules = (cars: KnownCar[]) => `
Auto (pole car):
- Auta rodiny (JSON): ${JSON.stringify(cars.map((c) => ({ id: c.id, nazev: c.name, spz: c.plate, model: c.model, ...(c.vin ? { vin: c.vin } : {}), palubni_deska: c.dash })))}
- Přidej jednu položku do car za každou věc kolem auta ve zprávě: doklad nebo zprávu z autoservisu (servis, prohlídka, oprava, výměna oleje), pneuservisu (přezutí, nákup pneumatik), STK nebo emisí (protokol), povinné ručení nebo havarijní pojištění, dálniční známku, a fotku tachometru nebo palubní desky se stavem kilometrů. Patří sem i doklady o autě samém (technický průkaz, osvědčení o registraci, kupní smlouva, faktura za auto) a NÁKUP dílů, náplní a příslušenství do auta v obchodě nebo e-shopu (stěrače, žárovky, motorový olej, kapaliny, autobaterie, filtry, brzdové destičky, autokosmetika, koberečky, nosiče, sněhové řetězy, autosedačky…), i potvrzení objednávky. ${cars.length ? "Patří sem i TANKOVÁNÍ a NABÍJENÍ auta: účtenka z čerpací nebo nabíjecí stanice i věta, kterou rodič napsal sám (\"tankování 1500\", \"natankoval jsem 42 litrů za 1600, tachometr 123 400\"). Takové tankování nepatří do expenses. Mytí a parkování NE." : "Tankování, nabíjení, mytí a parkování NE."} Jinak je car prázdné.
- Doklad o placení patří i do receipts (když se účtenky čtou), do car ho dej navíc.
- carId: id auta z rodiny podle SPZ, VIN nebo modelu na dokladu, u fotky tachometru podle vzhledu palubní desky (palubni_deska). Když si nejsi jistý, "". Když je v rodině jen jedno auto a nic tomu neodporuje, jeho id.
- plate: SPZ, když je vidět, jinak "". model: značka a model auta (např. "Škoda Octavia"), když je poznat, jinak "".
- kind: "servis" (servisní prohlídka, výměna oleje a filtrů), "oprava", "stk" (STK nebo emise; z protokolu o technické prohlídce opiš datum kontroly, stav počítadla ujeté vzdálenosti do km a datum příští prohlídky do stkUntil), "prezuti" (přezutí, uskladnění pneu), "pneu" (nákup pneumatik), "pojisteni", "znamka" (dálniční známka), "tank" (tankování nebo nabíjení), "km" (jen stav kilometrů, např. fotka tachometru), "jine" (nákup dílů, náplní a příslušenství), "doklad" (technický průkaz, osvědčení o registraci, kupní smlouva nebo faktura za auto).
- Tankování nebo nabíjení má kind "tank": liters množství (litry nebo kWh), fuelUnit "l" nebo "kWh", notFull true jen když rodič výslovně řekne, že to nebylo do plna, price celková částka za palivo (ne cena za litr ani jiné zboží na účtence), title "Tankování" nebo "Nabíjení" v jazyce výstupu a druh paliva, když je uvedený, shop název stanice. Když ho rodič popisuje sám a den neříká, date je dnešní datum. Stav tachometru ze stejné zprávy (fotka, věta, účtenka) dej do km téhle položky a zvláštní položku "km" k němu nepřidávej. U ostatních druhů je liters 0, fuelUnit "" a notFull false.
- vin: VIN (17 znaků, kolonka E v osvědčení o registraci), když je vidět, jinak "". carYear: rok výroby auta (nebo rok první registrace, když rok výroby není), jinak 0. carBought: u kupní smlouvy nebo faktury za auto den koupě (YYYY-MM-DD), jinak "".
- Model auta poznáš i z názvu zboží (např. "Stěrače pro Peugeot 5008" = model "Peugeot 5008", carId toho auta, když ho rodina má).
- part: u nákupu dílu nebo věci do auta krátký obecný název v jednotném tvaru, podle kterého se nákupy téže věci seskupí (např. "Stěrače", "Žárovky", "Motorový olej", "Autobaterie", "Pneumatiky", "Brzdové destičky", "Kapalina do ostřikovačů"); u služby bez nákupu dílu "".
- oil: true, když se měnil motorový olej.
- date: den, kdy se událost skutečně stala (YYYY-MM-DD). U servisního dokladu použij datum návštěvy/servisu, u STK datum kontroly, u přezutí datum přezutí, u nákupu datum nákupu a u fotky tachometru datum pořízení, pokud je uvedené. Nikdy nepoužívej datum nahrání zprávy, dnešní datum ani datum platnosti jako datum události; pokud datum události není doložené, vrať "". km: stav tachometru jako číslo (z dokladu nebo fotky), jinak 0.
- title: krátce co se dělalo, v jazyce výstupu (např. "Servisní prohlídka, výměna oleje", "Přezutí na zimní", "4× Michelin Alpin 205/55 R16").
- price, currency: celková cena (číslo) a kód měny, jinak 0 a "CZK".
- shop: název servisu nebo obchodu krátce, shopDomain jeho web (jen doména, např. "pneu-kvalitne.cz"), shopPhone telefon, shopAddress adresa provozovny. Co není, "".
- season: u přezutí sada, která je PO přezutí na autě ("summer" letní, "winter" zimní); u nákupu pneumatik druh pneumatik; jinak "".
- tireSize: rozměr pneumatik (např. "205/55 R16"), tireYear: rok výroby pneumatik (z DOT, např. DOT 3421 = 2021), jinak "" a 0.
- stkUntil: u STK datum příští prohlídky (YYYY-MM-DD), jinak "". validUntil: u pojištění konec platnosti, u dálniční známky konec platnosti (elektronická platí rok od začátku), jinak "".
- dash: u fotky tachometru nebo palubní desky krátký popis jejího vzhledu, podle kterého jde auto příště poznat (tvar a barvy budíků, displej, logo na volantu), jinak "".`;

const RECEIPT_RULES = `
Účtenky (pole receipts):
- Když je ve zprávě doklad o nákupu (účtenka z obchodu, paragon, faktura nebo daňový doklad za zboží, potvrzení objednávky nebo platby z e-shopu, záruční list), přidej každý takový nákup jako jednu položku do receipts. Víc účtenek na fotkách = víc položek. Jinak je receipts prázdné.
- Zaplacená účtenka sama o sobě nevytváří žádnou položku v items (žádný úkol "Zaplatit" ani událost "Nákup"). Úkol v items vytvoř jen tehdy, když z dokladu něco plyne: faktura, která ještě zaplacená není a má splatnost (kind "pay"), vyzvednutí zásilky (kind "parcel").
- shop: obchod nebo e-shop krátce, jak se běžně píše (např. "Alza", "Lidl", "IKEA", "Datart", "Baťa"), bez s.r.o. a adresy.
- brand: webová adresa (jen doména, např. "philips.com", "bata.cz", "ikea.com") značky nebo výrobce hlavní koupené věci, když je značka známá, jinak "".
- shopDomain: webová adresa obchodu nebo e-shopu (jen doména, např. "tesco.cz", "alza.cz", "sinsay.com"), když ji znáš, jinak "".
- shopAddress: adresa prodejny, kde se nakupovalo, přesně jak je na dokladu (ulice a číslo, město, případně název obchodního centra), jinak "". Ne sídlo firmy, když se liší od prodejny; u e-shopu "".
- date: datum nákupu (YYYY-MM-DD), u e-shopu datum objednávky nebo vystavení dokladu; když není, "".
- total: celková zaplacená cena jako číslo (když není, 0), currency kód měny ("CZK", "EUR"…).
- product: co se koupilo, krátce a srozumitelně, v jazyce výstupu (např. "Pračka Bosch Serie 6", "Zimní boty Kubík", "Nákup potravin"). Zkratky z účtenky rozepiš, když je jasné, co znamenají. U víc věcí ta hlavní nebo nejdražší, případně souhrn.
- lines: jednotlivé položky dokladu (name rozepsaný srozumitelně, qty počet nebo 0, price cena za řádek nebo 0), nejvýš 60. Slevy a zálohy za obaly vynech.
- warranty: true, když je mezi věcmi zboží, u kterého má smysl hlídat záruku (elektronika, spotřebiče, nářadí, nábytek, kola, sportovní vybavení, hračky, oblečení a boty, brýle). false u potravin, drogerie, léků, jízdenek, vstupenek, služeb, ubytování a stravování.
- warrantyMonths: délka záruky v měsících jen tehdy, když je na dokladu výslovně uvedená (např. "záruka 36 měsíců", "prodloužená záruka 5 let" = 60). Jinak 0 (platí zákonných 24 měsíců).
- online: true, když jde o nákup přes internet (e-shop, objednávka doručená domů nebo na výdejní místo).`;

/** „https://www.Philips.com/cs“ → „philips.com“; nesmyslné → "" */
export function cleanDomain(s: string) {
  const d = String(s || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#\s]/)[0];
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) && d.length <= 80 ? d : "";
}
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

let client: Anthropic | null = null;
function anthropic() {
  if (!client) client = new Anthropic(); // čte ANTHROPIC_API_KEY z prostředí
  return client;
}

/** Poslední chyba, kvůli které API odmítlo rozšířené schéma (pro správce v chatu) */
let lastSchemaError = "";
/** Vrátí a smaže poslední chybu rozšířeného schématu */
export function takeSchemaError() { const e = lastSchemaError; lastSchemaError = ""; return e; }

export async function extractItems(input: {
  kids: Kid[]; text?: string; note?: string; images?: ImageInput[]; pdfs?: PdfInput[]; events?: KnownEvent[]; lang?: Lang; model?: string; meter?: Meter;
  /** Časové pásmo účtu (profiles.tz) */
  tz?: string;
  /** Zkouška bez registrace: strop vstupních tokenů (jinak "too_big"), kratší odpověď a bez zkoušení dražším modelem */
  trial?: { maxTokens: number };
  /** Číst i účtenky (zatím jen správci): nalezené nákupy dostane tato funkce */
  onReceipts?: (r: FoundReceipt[]) => void;
  /** Číst i předplatné (tarif Zlatá klasika a vyšší): nalezené pravidelné platby dostane tato funkce */
  onSubs?: (s: FoundSub[]) => void;
  /** Číst i věci kolem auta (modul Auto, od Zlaté klasiky): auta rodiny a funkce, která nalezené záznamy dostane */
  car?: { cars: KnownCar[]; on: (r: FoundCar[]) => void };
  /** Zapsat do Kroniky, když o to rodič požádá nebo napíše vzpomínku: kroniky, kam smí psát, a funkce, která zápisy dostane */
  chron?: { books: KnownBook[]; on: (r: FoundChron[]) => void };
  /** Uložit napsaný výdaj: vlastní kategorie rodiny a funkce, která výdaje dostane */
  expenses?: { cats: { id: string; name: string }[]; on: (r: FoundExpense[]) => void };
  /** Písemky a domácí úkoly k hodinám v Rozvrhu: děti s rozvrhem a funkce, která nalezené dostane */
  work?: { kids: WorkKid[]; on: (r: FoundWork[]) => void };
  /** Zápis do Návyků větou: návyky člověka a dětí a funkce, která zápisy dostane */
  habits?: { list: KnownHabit[]; on: (r: FoundHabit[], created: RawHabit[]) => void };
  /** Vlastní věta pro Narozeniny, Dárky, Nemoc, Hlídač termínů a Kapesné: které moduly číst a funkce, která nalezené dostane */
  own?: { mods: OwnMod[]; pocket: PocketKid[]; on: (r: OwnRaw) => void };
  /** Úkoly, o kterých rodič píše, že jsou hotové: {id uložené položky, den termínu u opakovaného} */
  onDone?: (r: { id: string; day: string }[]) => void;
  /** Moduly, které účet nemá v tarifu: jen se pozná, že o ně zpráva žádá */
  offer?: { mods: Mod[]; on: (m: Mod[]) => void };
  /** Člověk sám vybral, kam zpráva patří: modul se přečte rovnou, bez hledání událostí a úkolů. Úkol jde hlavním čtením. */
  target?: Target;
}): Promise<Found[]> {
  const { kids, text = "", note = "", images = [], pdfs = [], events = [], lang = "cs", model, meter, tz, trial, onReceipts, onSubs, car, chron, expenses, work, habits, own, onDone, offer, target } = input;
  const direct = target && target !== "task" ? target : undefined;
  if (!text.trim() && !images.length && !pdfs.length) throw new ExtractError("bad_input", "Prázdná zpráva");

  const content: Anthropic.ContentBlockParam[] = [];
  for (const p of pdfs) content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: p.data } });
  for (const im of images) content.push({ type: "image", source: { type: "base64", media_type: im.media_type, data: im.data } });
  content.push({
    type: "text",
    text: (text.trim() ? "Zpráva:\n" + text.slice(0, 40000) : "Zpráva je v přiložených souborech.") +
      (note.trim() ? "\n\nPoznámka rodiče ke zprávě (důležitý kontext, má přednost před obsahem zprávy a platí pro všechny položky, pokud neříká jinak):\n" + note.slice(0, 2000) : "") +
      (target === "task" ? "\n\nRodič v aplikaci sám vybral, že z této zprávy má být úkol. Vytvoř v items aspoň jednu položku type \"ukol\" s krátkým názvem podle textu rodiče, i když by ses jinak rozhodl, že tu nic k zapsání není. Když den neříká, date nech prázdné." : ""),
  });

  const smart = process.env.CLAUDE_MODEL || "claude-sonnet-5-5";
  if (trial) {
    // Spočítat tokeny zprávy (bez pokynů pro AI) ještě před čtením: počítání je zdarma, velký dokument se vůbec nepošle
    let n = Infinity;
    try { n = (await anthropic().messages.countTokens({ model: model || smart, messages: [{ role: "user", content }] })).input_tokens; }
    catch (e) {
      if (e instanceof Anthropic.BadRequestError) throw new ExtractError("too_big", e.message);
      throw new ExtractError("failed", e instanceof Error ? e.message : "count failed", true);
    }
    if (n > trial.maxTokens) throw new ExtractError("too_big", "Zkouška: " + n + " tokenů");
  }
  const mods: ReadMod[] = [...(onReceipts ? ["receipts" as const] : []), ...(onSubs ? ["subs" as const] : []), ...(car ? ["car" as const] : []),
    ...(chron ? ["chron" as const] : []), ...(expenses ? ["expenses" as const] : []), ...(work ? ["work" as const] : []), ...(habits ? ["habits" as const] : []), ...(own?.mods || [])];
  const parsedMod = async (mod: ReadMod, m: string) => {
    const r = await anthropic().messages.parse({
      model: m, max_tokens: 8000,
      system: modPrompt(mod, lang, { cars: car?.cars, kids, books: chron?.books || [], cats: expenses?.cats || [], school: work?.kids || [], pocket: own?.pocket || [], habits: habits?.list || [] }, mod === direct, tz),
      messages: [{ role: "user", content }],
      output_config: { effort: "low", format: zodOutputFormat(MOD_SCHEMA[mod]) },
    });
    measure(meter, m, r.usage);
    return r.parsed_output || {};
  };
  const asked: Mod[] = [...mods, ...(offer?.mods || [])];
  const call = (m: string) => anthropic().messages.parse({
    model: m,
    max_tokens: trial ? 6000 : 16000,
    system: systemPrompt(kids, events.slice(0, 100), lang, asked, car?.cars, tz, work?.kids, own?.pocket, !!onDone, habits?.list),
    messages: [{ role: "user", content }],
    output_config: { effort: "medium", format: zodOutputFormat(resultSchema(asked)) },
  });
  // Spotřebu tokenů zapíšeme i u neúspěšné odpovědi (zaplacená je stejně)
  const ask = async (m: string) => { const r = await call(m); measure(meter, m, r.usage); used = m; return r; };
  let used = model || smart;
  let res;
  if (!direct) try {
    try { res = await ask(model || smart); }
    catch (e) {
      // Levnější model něco nezvládl (např. velké PDF): zkusíme to jednou chytřejším
      if (trial || !model || model === smart || e instanceof Anthropic.RateLimitError) throw e;
      console.error("extract fallback", model, e instanceof Error ? e.message : e);
      res = await ask(smart);
    }
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) throw new ExtractError("rate_limited", "Moc požadavků");
    if (e instanceof Anthropic.BadRequestError) throw new ExtractError("bad_input", e.message);
    throw new ExtractError("failed", e instanceof Error ? e.message : "Neznámá chyba", e instanceof Anthropic.APIError);
  }
  if (res?.stop_reason === "refusal") throw new ExtractError("refused", "Odmítnuto");
  const parsed = (res ? res.parsed_output : { items: [], more: mods }) as z.infer<typeof ResultSchema> & { receipts?: z.infer<typeof ReceiptSchema>[]; subs?: z.infer<typeof SubSchema>[]; car?: z.infer<typeof CarSchema>[]; chron?: z.infer<typeof ChronSchema>[]; expenses?: z.infer<typeof ExpenseSchema>[]; work?: z.infer<typeof WorkSchema>[]; habits?: z.infer<typeof HabitSchema>[]; newHabits?: RawHabit[] } & OwnRaw | null;
  if (!parsed) throw new ExtractError("failed", "Odpověď nešla přečíst");
  // Druhý krok: moduly, které hlavní čtení označilo, každý zvlášť (souběžně). Chyba modulu čtení kalendáře nezkazí.
  const wanted = (parsed as { more?: Mod[] }).more || [];
  const more = mods.filter((m) => wanted.includes(m));
  if (offer) offer.on(offer.mods.filter((m) => wanted.includes(m)));
  await Promise.all(more.map(async (mod) => {
    try {
      Object.assign(parsed, await parsedMod(mod, used).catch((e) => {
        // Vybraný cíl je celé čtení: když ho levnější model nezvládne, zkusí to chytřejší
        if (mod !== direct || used === smart || e instanceof Anthropic.RateLimitError) throw e;
        return parsedMod(mod, smart);
      }));
    } catch (e) {
      // Zápis do Kroniky se povede i bez AI (níže), u ostatních se dá čtení zkusit znovu
      if (mod === direct && mod !== "chron") throw new ExtractError(e instanceof Anthropic.RateLimitError ? "rate_limited" : "failed", e instanceof Error ? e.message : "Neznámá chyba");
      const msg = e instanceof Error ? e.message : String(e);
      console.error("extract module failed", mod, msg);
      lastSchemaError = mod + ": " + msg;
    }
  }));
  if (onReceipts) onReceipts((parsed.receipts || []).slice(0, 10).map((r) => ({
    shop: r.shop.trim().slice(0, 80), shopAddress: r.shopAddress.trim().slice(0, 200), brand: cleanDomain(r.brand), shopDomain: cleanDomain(r.shopDomain), date: isDate(r.date) ? r.date! : "",
    total: typeof r.total === "number" && Number.isFinite(r.total) && r.total > 0 ? Math.round(r.total * 100) / 100 : null,
    currency: /^[A-Z]{3}$/.test(r.currency) ? r.currency : "CZK", product: r.product.trim().slice(0, 140),
    lines: r.lines.slice(0, 60).map((l) => ({ name: l.name.trim().slice(0, 120), qty: typeof l.qty === "number" && l.qty > 0 ? l.qty : null, price: typeof l.price === "number" && l.price !== 0 ? l.price : null }))
      .filter((l) => l.name),
    warranty: r.warranty, warrantyMonths: typeof r.warrantyMonths === "number" && r.warrantyMonths > 0 ? Math.min(Math.round(r.warrantyMonths), 240) : null,
    online: r.online,
  })));
  if (onSubs) onSubs((parsed.subs || []).slice(0, 10).filter((x) => x.name.trim()).map((x) => ({
    name: x.name.trim().slice(0, 80), domain: cleanDomain(x.domain), category: x.category,
    amount: typeof x.amount === "number" && Number.isFinite(x.amount) && x.amount > 0 ? Math.round(x.amount * 100) / 100 : null,
    currency: /^[A-Z]{3}$/.test(x.currency) ? x.currency : "CZK", period: x.period,
    nextPay: isDate(x.nextPay) ? x.nextPay! : "", contractUntil: isDate(x.contractUntil) ? x.contractUntil! : "",
    noticeDays: typeof x.noticeDays === "number" && x.noticeDays > 0 ? Math.min(Math.round(x.noticeDays), 730) : null,
    autoRenew: x.autoRenew, cancelUrl: /^https:\/\/[^\s]+$/.test(x.cancelUrl.trim()) ? x.cancelUrl.trim().slice(0, 300) : "",
    advances: advPlan(x).map((a) => ({ day: a.day, amount: Math.round(a.amount * 100) / 100 })), autoPay: x.autoPay,
  })));
  if (car) {
    const ids = new Set(car.cars.map((c) => c.id));
    const num = (n: number | null) => (typeof n === "number" && Number.isFinite(n) ? n : null);
    car.on((parsed.car || []).slice(0, 10).map((c) => ({
      carId: c.carId && ids.has(c.carId) ? c.carId : "", plate: c.plate.trim().slice(0, 20), model: c.model.trim().slice(0, 60),
      vin: /^[A-HJ-NPR-Z0-9]{11,17}$/.test((c.vin || "").replace(/\s/g, "").toUpperCase()) ? c.vin.replace(/\s/g, "").toUpperCase() : "",
      carYear: typeof c.carYear === "number" && c.carYear > 1950 && c.carYear < 2100 ? Math.round(c.carYear) : null, carBought: isDate(c.carBought) ? c.carBought : "", kind: c.kind, oil: !!c.oil,
      date: isDate(c.date) ? c.date! : "", km: num(c.km) && c.km! > 0 && c.km! < 5_000_000 ? Math.round(c.km!) : null,
      title: c.title.trim().slice(0, 140), part: (c.part || "").trim().slice(0, 60), price: num(c.price) ? Math.round(c.price! * 100) / 100 : null,
      currency: /^[A-Z]{3}$/.test(c.currency) ? c.currency : "CZK", shop: c.shop.trim().slice(0, 80), shopDomain: cleanDomain(c.shopDomain),
      shopPhone: c.shopPhone.replace(/[^\d+ ]/g, "").trim().slice(0, 20), shopAddress: c.shopAddress.trim().slice(0, 200), season: c.season,
      tireSize: c.tireSize.trim().slice(0, 30), tireYear: num(c.tireYear) && c.tireYear! > 1990 && c.tireYear! < 2100 ? Math.round(c.tireYear!) : null,
      stkUntil: isDate(c.stkUntil) ? c.stkUntil! : "", validUntil: isDate(c.validUntil) ? c.validUntil! : "", dash: c.dash.trim().slice(0, 300),
      liters: num(c.liters) && c.liters! > 0 && c.liters! < 2000 ? Math.round(c.liters! * 100) / 100 : null, fuelUnit: c.fuelUnit === "kWh" ? "kWh" : "l", notFull: !!c.notFull,
    })));
  }

  const ids = new Set(kids.map((k) => k.id));
  const today = todayFor(tz).iso;
  const past = (d: string) => (isDate(d) && !Number.isNaN(+new Date(d + "T12:00:00Z")) && new Date(d + "T12:00:00Z").toISOString().slice(0, 10) === d && d <= today ? d : today);
  // Vybraná Kronika se zapíše vždy, i kdyby ji AI nevyplnila: s textem rodiče, ke dni fotky nebo k dnešku
  if (chron && direct === "chron" && !(parsed.chron || []).some((c) => c.text.trim() || c.title.trim()))
    parsed.chron = [{ bookId: "", day: "", title: "", text: [note, text].map((x) => x.trim()).filter(Boolean).join("\n"), place: "", people: [], photos: [] }];
  if (chron) {
    const list = (parsed.chron || []).slice(0, 10), books = new Set(chron.books.map((b) => b.id));
    const all = images.map((_, k) => k + 1), used = new Set(list.flatMap((c) => c.photos));
    // Fotka, kterou AI k žádnému zápisu nedala, patří k prvnímu, ať se neztratí
    const photosOf = (c: FoundChron, k: number) => (list.length === 1 ? all : all.filter((n) => c.photos.includes(n) || (k === 0 && !used.has(n))));
    // Den, který rodič neřekl, je den první fotky, která ho má; jinak dnešek
    const dayOf = (c: FoundChron, k: number) => past(c.day.trim() || photosOf(c, k).map((n) => images[n - 1].day || "").find(Boolean) || "");
    chron.on(list.map((c, k) => ({
      bookId: books.has(c.bookId) ? c.bookId : "", day: dayOf(c, k), title: c.title.trim().slice(0, 200), text: c.text.trim().slice(0, 20000), place: c.place.trim().slice(0, 200),
      people: [...new Set(c.people)].filter((x) => ids.has(x)), 
      photos: photosOf(c, k),
    })).filter((c) => c.text || c.title || c.photos.length));
  }
  if (expenses) {
    const young = new Set(kids.filter((k) => !k.adult).map((k) => k.id));
    expenses.on((parsed.expenses || []).slice(0, 20).filter((x) => Number.isFinite(x.amount) && Math.abs(x.amount) >= 0.01 && Math.abs(x.amount) < 1e9).map((x) => ({
      income: x.income, amount: Math.round(Math.abs(x.amount) * 100) / 100, currency: /^[A-Z]{3}$/.test(x.currency) ? x.currency : "",
      name: x.name.trim().slice(0, 80), day: past(x.day), cat: x.cat.trim(), kid: young.has(x.kid) ? x.kid : "",
    })));
  }
  if (work) {
    const mine = new Set(work.kids.map((k) => k.id));
    work.on((parsed.work || []).slice(0, 20).map((w) => ({ kid: mine.has(w.kid) ? w.kid : "", k: w.kind, d: isDate(w.day) ? w.day : "", s: w.subject.trim().slice(0, 80), x: w.text.replace(/\s+/g, " ").trim().slice(0, 300) }))
      .filter((w) => w.s || w.x));
  }
  if (habits) {
    const mine = new Set(habits.list.map((h) => h.id));
    habits.on((parsed.habits || []).slice(0, 20).filter((x) => mine.has(x.id)).map((x) => ({ id: x.id, day: past(x.day), done: x.done, n: Number.isFinite(x.n) && x.n > 0 ? Math.min(100000, Math.round(x.n)) : 0, total: x.total })), parsed.newHabits || []);
  }
  if (own) own.on({ days: parsed.days, gifts: parsed.gifts, sick: parsed.sick, docs: parsed.docs, pocket: parsed.pocket });
  // Pro rodiče: když je v rodině jen jeden dospělý, patří úkol rovnou jemu. Úkol přiřazený dospělému není „pro rodiče“.
  const adults = kids.filter((k) => k.adult);
  const isAdult = (id: string) => adults.some((k) => k.id === id);
  const kidsOnly = kids.filter((k) => !k.adult);
  const who = (childId: string, parents: boolean, group: string): { childId: string; forParents: boolean; forKids?: boolean } => {
    // Celá rodina = rodiče i děti; Děti = všechny děti (jediné dítě rovnou jemu)
    if (group === "family" && kids.length > 1) return { childId: "", forParents: true, forKids: true };
    if (group === "kids" && kidsOnly.length > 1) return { childId: "", forParents: false, forKids: true };
    if (group === "kids" && kidsOnly.length === 1) return { childId: kidsOnly[0].id, forParents: false };
    if (!parents || !adults.length) return { childId, forParents: false };
    if (adults.length === 1) return { childId: adults[0].id, forParents: false };
    // Pro oba rodiče (např. „rodiče na večeři“): u dospělého zůstane jen „Rodiče“, u dítěte „Rodiče · dítě“
    return { childId: childId && isAdult(childId) ? "" : childId, forParents: true };
  };
  const known = new Set(events.map((e) => e.id));
  const knownEvents = new Set(events.filter((e) => (e.type || "udalost") === "udalost").map((e) => e.id));
  // Změna nebo zrušení musí mířit na uloženou položku. Zrušení neznámé věci se zahodí, ostatní je nová položka.
  const openTasks = new Set(events.filter((e) => e.type === "ukol").map((e) => e.id));
  onDone?.(parsed.items.filter((x) => x.action === "done" && x.matchId && openTasks.has(x.matchId)).map((x) => ({ id: x.matchId!, day: isDate(x.occurrence) ? x.occurrence! : "" })));
  const items = parsed.items.filter((x) => x.action !== "done" && (x.action !== "cancel" || (x.matchId && known.has(x.matchId))));
  const newIds = items.map(() => uid());
  const byKey = new Map<string, string>();
  // Událost, která už je uložená (same/update), má úkol připojit k té uložené, ne k nové, která se neuloží
  const savedId = (x: (typeof items)[number]) => (x.action !== "new" && x.matchId && known.has(x.matchId) ? x.matchId : "");
  items.forEach((x, k) => { if (x.type === "udalost" && x.key) byKey.set(x.key, savedId(x) || newIds[k]); });
  return items.map((x, k) => {
    const match = x.action !== "new" && x.matchId && known.has(x.matchId) ? x.matchId : "";
    const action: Action = match && x.action !== "done" ? x.action : "new";
    return {
      id: newIds[k],
      parentId: x.type === "udalost" || !x.eventKey ? "" : byKey.get(x.eventKey) || (knownEvents.has(x.eventKey) ? x.eventKey : ""),
      type: x.type,
      title: x.title.slice(0, 140),
      date: isDate(x.date) ? x.date! : "",
      time: isTime(x.time) ? x.time! : "",
      ...(x.type === "udalost" ? cleanEnd({ date: isDate(x.date) ? x.date! : "", time: isTime(x.time) ? x.time! : "", endDate: x.endDate || "", endTime: x.endTime || "" })
        // Úkol „Nejpozději do“ (lhůta) se ukládá jako konec = stejný den
        : { endDate: x.by && isDate(x.date) && !x.repeat ? x.date! : "", endTime: "" }),
      place: x.place.slice(0, 140),
      ...who(x.childId && ids.has(x.childId) ? x.childId : kids.length === 1 ? kids[0].id : "", x.parents, x.group),
      note: x.note.slice(0, 240),
      // Nesmyslné datum nebo čas od AI (30. 2., 25:99) zůstane prázdné a záznam jde ke kontrole
      uncertain: (x.date && !isDate(x.date) ? dictText(lang, "review.noDate") : x.time && !isTime(x.time) ? dictText(lang, "review.badTime")
        : lang !== "cs" && isNoDateCs(x.uncertain) ? dictText(lang, "review.noDate") : x.uncertain).slice(0, 120),
      repeat: x.repeat,
      until: isDate(x.until) ? x.until! : "",
      action,
      matchId: match,
      change: action === "update" || action === "cancel" ? x.change.slice(0, 160) : "",
      occurrence: match && isDate(x.occurrence) ? x.occurrence! : "",
      kind: x.type === "ukol" ? x.kind : "",
      remind: remindOf(x.remind, isTime(x.time)),
      ...(x.type === "ukol" && x.kind === "parcel" ? { repeat: "" as const, until: "", pay: {
        carrier: x.carrier.trim().slice(0, 60), code: x.parcelCode.trim().slice(0, 80), pin: x.pin.trim().slice(0, 60),
      } } : {}),
      ...(x.type === "ukol" && x.kind === "pay" ? { pay: {
        amount: parseAmount(x.amount ?? 0), currency: /^[A-Z]{3}$/.test(x.currency) ? x.currency : "CZK",
        account: x.account.slice(0, 60), vs: x.vs.replace(/\D/g, "").slice(0, 10), msg: x.msg.replace(/\*/g, "").slice(0, 60),
      } } : {}),
    };
  });
}

/**
 * Upozornění od AI do tvaru, jak je ukládá apka (items.remind): minuty před začátkem oddělené čárkou.
 * S časem: minuty před začátkem. Bez času: dny předem → minuty před půlnocí toho dne
 * (0 = v ten den v 7:00 = -420, 1 = večer předem v 18:00 = 360, N = N dní předem v 18:00).
 * Prázdné = podle nastavení rodiče.
 */
export function remindOf(list: number[] | undefined, timed: boolean) {
  const out = new Set<number>();
  for (const n of list || []) {
    if (!Number.isFinite(n) || n < 0) continue;
    if (timed) out.add(Math.min(Math.round(n), 365 * 1440));
    else { const d = Math.min(Math.round(n), 365); out.add(d === 0 ? -420 : (d - 1) * 1440 + 360); }
  }
  return [...out].sort((a, b) => b - a).slice(0, 5).join(",");
}

/** Položka, u které si AI nebyla ničím nejistá: ví se, pro koho je, a událost má datum. Jen takové se smí uložit bez kontroly. */
export function isCertain(i: Found) {
  return (!!i.childId || !!i.forParents) && !i.uncertain && (i.type !== "udalost" || !!i.date);
}
