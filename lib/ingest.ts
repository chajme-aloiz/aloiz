// Společná cesta pro zprávy, které přijdou mimo aplikaci (přeposlaný e-mail, WhatsApp):
// přečíst přes AI, uložit zdroj, jisté položky uložit rovnou, zbytek nechat ke kontrole.
import { todayIn } from "./tz.js";
import { isOfficialHoliday } from "./holidays.js";
import { extractItems, isCertain, type Found, type FoundCar, type FoundChron, type FoundExpense, type FoundReceipt, type FoundSub, type ImageInput, type Kid, type KnownCar, type Mod, type OwnRaw, type PdfInput, type Target } from "@/lib/extract";
import { receiptsFor, saveReceipts } from "@/lib/receipts";
import { subsFor, saveSubs } from "@/lib/subs-server";
import { carFor, familyCars, saveCarEntries } from "@/lib/cars";
import { chronicleFor, saveChronEntries } from "@/lib/chronicle-server";
import { expensesFor, hasConsent, ownCats, saveFound } from "@/lib/expenses-server";
import { saveNotes, timetableFor, workTables, type FoundWork } from "@/lib/timetable-server";
import { isAvoid } from "@/lib/habits.js";
import { createHabits, habitsFor, saveHabitDays, type FoundHabit, type RawHabit } from "@/lib/habits-server";
import { ownCount, ownFor, saveDone, saveOwn, splitOwn, type OwnAsk, type Place } from "@/lib/own-server";
import { placesOf } from "@/lib/own-entries.js";
import { adminClient } from "@/lib/supabase-server";
import { S, normLang } from "@/lib/i18n-server";
import { dictText } from "@/lib/i18n-dict";
import { accessFor, namesOf, inScope, privateToOtherUser, scopeOf } from "@/lib/family";
import { findDup } from "@/lib/dup.js";
import { planChange } from "@/lib/change.js";
import { isRepeat } from "@/lib/repeat.js";
import { selfIdOf } from "@/lib/self-name";
import { freeAgain, freeModel, needLojzik, newMeter, spendLojzik } from "@/lib/lojzik";
import { assignToLink } from "@/lib/link-who.js";
import { ownPersonal } from "@/lib/mail-who.js";
import { announceNew, broadcastNews } from "@/lib/news";
import { checkSize } from "@/lib/msg-limits";
import { sealKeys, sealSource } from "@/lib/source-seal";
import { markAuthor } from "@/lib/item-author";

type Db = ReturnType<typeof adminClient>;
export type SourceFile = { data: Buffer; type: string; name: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Profile = Record<string, any> & { id: string };

/** direct = uloženo rovnou, review = čeká na kontrolu, same = už v kalendáři bylo, updated = upravená uložená položka */
export type IngestResult = { items: Found[]; direct: Found[]; review: Found[]; same: Found[]; updated: Found[]; kids: Kid[];
  /** Uložená zpráva, ze které záznamy jsou (aplikace podle ní pozná, co si člověk vložil sám). */
  sourceId?: string;
  /** Uložilo záznamy označené tečkou do prvního otevření. */
  needsCheck?: boolean;
  /** Cíl pro upozornění po uložení; položky s tečkou se nesměrují na Ke kontrole. */
  notificationUrl?: string;
  /** Uložené účtenky (zatím jen správci, lib/receipts.ts) */
  receipts?: FoundReceipt[];
  /** Účtenky, které už jsou uložené a znovu se nepřidaly. */
  receiptDuplicates?: FoundReceipt[];
  /** Uložená předplatná (tarif Zlatá klasika a vyšší, lib/subs-server.ts) */
  subs?: FoundSub[];
  /** Uložené záznamy do servisní knihy auta (modul Auto, lib/cars.ts) */
  cars?: number;
  /** Zápisy do Kroniky, o které si rodič řekl nebo které AI poznala jako vzpomínku (day = den, "" = víc dnů) */
  chron?: { n: number; day: string };
  /** Napsané výdaje a příjmy uložené do Výdajů */
  expenses?: { n: number; month: string };
  /** Písemky a úkoly zapsané k hodinám v Rozvrhu (dítě a den prvního zápisu) */
  work?: { n: number; kid: string; day: string };
  /** Zápisy do Návyků (den prvního) */
  habits?: { n: number; day: string };
  /** Písemky, u kterých se nepoznalo dítě nebo den: uložily se jako úkol (id), aplikace se zeptá a přesune je do Rozvrhu */
  workAsk?: (FoundWork & { id: string })[];
  /** Kam se co zapsalo, v pořadí pro řádek po přidání a odpověď v chatu (Kalendář, Úkoly, Nákup, Narozeniny…) */
  places?: Place[];
  /** Zápisy vlastní větou do Narozenin, Dárků, Nemoci, Hlídače a Kapesného a odškrtnuté úkoly */
  own?: Place[];
  /** Narozeniny bez dne a nemoc bez dítěte: uložily se jako úkol (id), aplikace se na zbytek zeptá */
  asks?: OwnAsk[];
  /** V příloze je školní rozvrh hodin: přečte ho až modul Rozvrh, když aplikace ví, čí je */
  timetable?: boolean;
  /** Zápis o přečtení (ai_usage) */
  usage?: string;
  /** Proč se do Kroniky nebo Výdajů nezapsalo: klíče textů aplikace (tarif, souhlas, chyba) */
  blocked?: string[] };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
const ITEM_COLS = "id,title,type,due_date,due_time,place,note,child_id,done,repeat_rule,repeat_until,skip_dates,parent_id,source_id";
// Konec akce („Do kdy“) jen když je spuštěné supabase/do-kdy.sql
const END_COLS = ITEM_COLS + ",end_date,end_time";
const missingPrivateColumn = (error: { message?: string } | null) =>
  !!error && /is_private/i.test(error.message || "") && /(column|schema cache|does not exist|could not find)/i.test(error.message || "");
const rowShape = (r: Row) => ({
  id: r.id, title: r.title || "", type: r.type, date: r.due_date || "", time: r.due_time || "", place: r.place || "", note: r.note || "",
  endDate: r.end_date || "", endTime: r.end_time || "",
  childId: r.child_id || "", repeat: r.repeat_rule || "", until: r.repeat_until || "", skip: r.skip_dates || [], parentId: r.parent_id || "",
});

type IngestInput = {
  text?: string; note?: string; images?: ImageInput[]; pdfs?: PdfInput[];
  label: string; kind: string; files?: SourceFile[];
  /** Člen rodiny, kterého se zpráva určitě týká (např. propojený účet Bakalářů dítěte). */
  childId?: string;
  /** Přeposlaný e-mail: komu byl původně poslán (adresy z hlavičky přeposlané zprávy). Osobní věci patří jemu, jinak tomu, kdo ho přeposlal. */
  recipients?: string[];
  /** Kam zprávu zapsat, když to člověk vybral sám (Přidat, „Kam s tím?“); jinam se nic nezapíše */
  target?: Target;
  /** „Kam s tím?“ po čtení, které nic nenašlo: jeho Lojzík platí i pro toto čtení (lib/lojzik.ts, freeAgain) */
  again?: string;
  /** E-mail, u kterého se nepotvrdilo, že opravdu přišel z uvedené schránky (lib/mail-auth.js): nic se neuloží ani nezmění bez schválení */
  unverified?: boolean;
  /** Poznat i školní rozvrh hodin (jen z aplikace, která ho pak pošle ke čtení modulu Rozvrh) */
  timetable?: boolean;
};

export async function ingest(db: Db, profile: Profile, input: IngestInput): Promise<IngestResult> {
  const r = await ingestCore(db, profile, input);
  const asked = new Set((r.asks || []).map((a) => a.id)), one = (m: string, n = 0, url = ""): Place[] => (n ? [{ m, n, ...(url ? { url } : {}) }] : []);
  r.places = [...placesOf([...r.direct, ...r.updated].filter((i) => !asked.has(i.id))) as Place[], ...(r.own || []), ...one("rc", r.receipts?.length), ...one("sb", r.subs?.length), ...one("car", r.cars),
    ...one("kr", r.chron?.n, "/?kronika=" + (r.chron?.day || "1")), ...one("ex", r.expenses?.n, "/?vydaje=" + r.expenses?.month), ...one("wk", r.work?.n, "/?rozvrh=" + r.work?.day + "&dite=" + encodeURIComponent(r.work?.kid || "")), ...one("hb", r.own?.some((p) => p.m === "hb") ? 0 : r.habits?.n, "/?navyky=" + r.habits?.day)];
  // Otevřená aplikace si záznamy znovu načte; a ukáže okno Nové záznamy.
  const n = r.direct.length + r.updated.length + r.review.length;
  const rc = r.receipts?.length || 0, sb = r.subs?.length || 0, car = r.cars || 0;
  const autoTypes: string[] = !input.unverified && Array.isArray(profile.auto_types) ? profile.auto_types : [];
  const approvalTypes: string[] = input.unverified ? ["receipt", "sub", "car"] : Array.isArray(profile.approval_types) ? profile.approval_types : [];
  const moduleApproval = (!!rc && approvalTypes.includes("receipt") && !autoTypes.includes("receipt"))
    || (!!sb && approvalTypes.includes("sub") && !autoTypes.includes("sub"))
    || (!!car && approvalTypes.includes("car") && !autoTypes.includes("car"));
  const needsApproval = ["bakalari", "edupage", "skolaonline", "twigsee"].includes(input.kind)
    || !!moduleApproval || (!!input.unverified && r.review.length > 0)
    || r.review.some((i) => i.action === "new" && approvalTypes.includes(i.type));
  const needsCheck = !!r.needsCheck || (!!rc && !autoTypes.includes("receipt"))
    || (!!sb && !autoTypes.includes("sub")) || (!!car && !autoTypes.includes("car"));
  const kr = r.chron?.n || 0, ex = r.expenses?.n || 0, wk = r.work?.n || 0, madeHabits = r.own?.find((p) => p.m === "hb"), hb = (r.habits?.n || 0) + (madeHabits?.n || 0);
  const itemIds = [...r.direct, ...r.updated].map((i) => i.id).filter(Boolean);
  const moduleUrl = rc ? "/?uctenky=1" : sb ? "/?predplatne=1" : car ? "/?auto=1" : r.chron ? "/?kronika=" + (r.chron.day || "1") : r.expenses ? "/?vydaje=" + r.expenses.month : r.work ? "/?rozvrh=" + r.work.day + "&dite=" + encodeURIComponent(r.work.kid) : madeHabits?.url ? madeHabits.url : r.habits ? "/?navyky=" + r.habits.day : "/";
  const notificationUrl = needsApproval
    ? "/?kontrola=1"
    : n === 1 && itemIds.length === 1 ? "/?polozka=" + encodeURIComponent(itemIds[0])
    : n ? "/?dnes=1" : moduleUrl;
  if (n || rc || sb || car) {
    try {
      const scope = await scopeOf(db, profile.id);
      await announceNew(db, profile, { n, rc, sb, car,
        familyId: scope.col === "family_id" ? String(scope.val) : undefined });
    } catch (e) { console.error("announce failed", e instanceof Error ? e.message : e); }
  }
  // Ostatním v rodině se narozeniny, nemoc a hotové úkoly jen znovu načtou
  const shared = (r.own || []).filter((p) => p.m !== "gifts" && p.m !== "pocket" && p.m !== "hb");
  if (shared.length) try {
    const scope = await scopeOf(db, profile.id);
    await announceNew(db, profile, { n: 0, quiet: true, familyId: scope.col === "family_id" ? String(scope.val) : undefined });
  } catch (e) { console.error("announce failed", e instanceof Error ? e.message : e); }
  // Osobní deník nesmí prozradit ani signál, proto o Kronice a Výdajích ví jen ten, kdo je zapsal
  if (kr || ex || wk || hb) await broadcastNews([profile.id], { n: 0, ...(kr ? { kr } : {}), ...(ex ? { ex } : {}), ...(wk ? { wk } : {}), ...(hb ? { hb } : {}) });
  return { ...r, needsCheck, notificationUrl };
}

async function ingestCore(db: Db, profile: Profile, input: IngestInput): Promise<IngestResult> {
  const lang = normLang(profile.lang);
  const L = S[lang];
  const scope = await scopeOf(db, profile.id);
  // Kdo má v rodině jen čtení (chůva, babička), nic nepřidává
  if (!(await accessFor(db, profile.id)).full) return { items: [], direct: [], review: [], same: [], updated: [], kids: [] };
  // Moc dlouhá zpráva se nečte a Lojzík se nestrhne (vyhodí TooLongError, lib/msg-limits.ts). Školní systémy se neomezují.
  if (!["bakalari", "edupage", "skolaonline", "twigsee"].includes(input.kind)) checkSize(input);
  // Došli Lojzíci: AI nepoužijeme (vyhodí NoLojzikError)
  const meter = newMeter();
  const paid = input.again && input.target ? await freeAgain(db, profile.id, input.again, meter) : false;
  const model = await needLojzik(db, profile).catch((e) => { if (paid) return freeModel(); throw e; });
  const [{ data: kidRows }, names, self, grown] = await Promise.all([
    inScope(db.from("children").select("*"), scope, "id"),
    namesOf(db, profile.id),
    selfIdOf(db, profile.id),
    adultMembers(db, scope),
  ]);
  // Vlastní pojmenování rodiče (např. „Bětka“) dostane AI jako další přezdívku.
  // Dospělý: jak je nastavené v Rodině, jinak Já a připojení rodiče (plný přístup).
  const kids: Kid[] = ((kidRows || []) as Row[]).map((r) => {
    const k: Kid = { id: r.id, name: r.name, cls: r.cls || "", school: r.school || "", nicks: r.nicks || "",
      self: r.id === self, adult: typeof r.adult === "boolean" ? r.adult : r.id === self || grown.has(r.id) };
    const own = names.get(k.id);
    return own && own !== k.name ? { ...k, nicks: [k.nicks, own].filter(Boolean).join(", ") } : k;
  });
  // Uložené položky, které může zpráva zopakovat, změnit nebo zrušit (a události, ke kterým může patřit nový úkol)
  const since = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const known = async (cols: string, ends: boolean) => {
    const fetch = async (withPrivacy: boolean) => {
      const q = inScope(db.from("items").select(withPrivacy ? cols + ",user_id,is_private" : cols), scope, "child_id");
      const r = await q.or(`due_date.gte.${since},repeat_rule.neq."",due_date.eq.""${ends ? `,end_date.gte.${since}` : ""}`)
        .not("kind", "in", "(bday,anniv,gift)") // narozeniny by vytlačily skutečné akce
        .order("due_date").limit(150);
      return { rows: (r.data || []) as unknown as Row[], error: r.error };
    };
    let r = await fetch(true);
    if (missingPrivateColumn(r.error)) r = await fetch(false);
    return r;
  };
  let res = await known(END_COLS, true);
  if (res.error) res = await known(ITEM_COLS, false);
  const knownRows = res.rows;
  const rows: Row[] = (knownRows || []).filter((r) => !privateToOtherUser(r, profile.id) && !(r.type !== "udalost" && r.done)
    && !(isRepeat(r.repeat_rule) && r.repeat_until && r.repeat_until < since)).slice(0, 100);
  const byId = new Map(rows.map((r) => [r.id as string, r]));
  const events = rows.map((r) => ({
    id: r.id, title: r.title, date: r.due_date || "", childId: r.child_id || "", type: r.type === "donest" ? "ukol" : r.type,
    time: r.due_time || "", place: r.place || "", repeat: r.repeat_rule || "", until: r.repeat_until || "",
    endDate: r.end_date || "", endTime: r.end_time || "",
  }));

  // Propojený účet: komu položky patří, když zpráva neříká jinak
  const linked = input.childId ? kids.find((k) => k.id === input.childId) : undefined;
  const note = linked
    ? [input.note, `Zpráva přišla ze školního účtu člena ${linked.name} (id ${linked.id}). Školní zprávy často neříkají, koho se týkají (jsou třeba pro celou třídu), takže výchozí je ${linked.name}: childId ${linked.id}. Jinak rozhodni jen tehdy, když to zpráva výslovně říká: parents true, když je to pro rodiče${linked.adult ? "" : " (zaplatit, podepsat, omluvit, schůzka…)"}; group "family" pro celou rodinu, "kids" pro všechny děti; jiný člen, když je výslovně jmenovaný nebo je to pro jeho roli (tatínci, maminky).`].filter(Boolean).join("\n")
    : input.note;
  // Přeposlaný e-mail: komu patří osobní věci (balík, objednávka…). Adresát z rodiny, jinak ten, kdo přeposlal.
  const owner = input.kind === "email" ? await mailOwner(db, profile, scope, self, input.recipients || []) : "";
  const ownerKid = owner ? kids.find((k) => k.id === owner) : undefined;
  const mailNote = ownerKid
    ? `Zprávu přeposlal e-mailem člen s "ja": true${ownerKid.self ? "" : `, původně byla určena členovi ${ownerKid.name} (id ${ownerKid.id})`}. Když je e-mail osobní (oslovuje adresáta "vy", "váš", "Vám": zásilka, balík, vyzvednutí balíku, objednávka, e-shop, faktura, rezervace, vstupenky, lékař, banka, práce), patří všechno z něj adresátovi: childId ${ownerKid.id}, parents false, group "". parents true nebo group dej jen tehdy, když zpráva výslovně mluví o rodičích, celé rodině nebo dětech (např. škola píše rodičům žáka), a childId jiného člena jen když je výslovně jmenovaný.`
    : "";
  // Celostátní prázdniny a státní svátky Aloiz ukazuje sám, ze zprávy je neukládáme (ani ke schválení)
  // Účtenky: správci a placené tarify (lib/receipts.ts), ze školních systémů nikdy
  const school0 = ["bakalari", "edupage", "skolaonline", "twigsee"].includes(input.kind);
  const autoTypes: string[] = !input.unverified && Array.isArray(profile.auto_types) ? profile.auto_types : [];
  const approvalTypes: string[] = Array.isArray(profile.approval_types) ? profile.approval_types : [];
  const captureMode = (type: string): "direct" | "dot" | "approval" =>
    school0 || input.unverified ? "approval" : autoTypes.includes(type) ? "direct" : approvalTypes.includes(type) ? "approval" : "dot";
  let found: FoundReceipt[] = [];
  const onReceipts = !school0 && await receiptsFor(db, profile) ? (r: FoundReceipt[]) => { found = r; } : undefined;
  // Předplatné: tarif Zlatá klasika a vyšší (lib/subs-server.ts), ze školních systémů nikdy
  let foundSubs: FoundSub[] = [];
  const onSubs = !school0 && await subsFor(db, profile) ? (s: FoundSub[]) => { foundSubs = s; } : undefined;
  // Auto: od Zlaté klasiky (lib/cars.ts), ze školních systémů nikdy; bez spuštěného auto.sql se nečte
  let carFound: FoundCar[] = [];
  const carList: KnownCar[] | null = !school0 && await carFor(db, profile) ? await familyCars(db, profile.id) : null;
  const car = carList ? { cars: carList, on: (r: FoundCar[]) => { carFound = r; } } : undefined;
  // Kronika a Výdaje: jen z toho, co člověk napsal sám (sdílení, Přidat, chat), ne ze škol a přeposlaných e-mailů.
  // Když je účet v tarifu nemá, AI jen pozná, že o ně zpráva žádá, a aplikace řekne proč se nezapsalo.
  let chronFound: FoundChron[] = [], spent: FoundExpense[] = [];
  const own = !school0 && input.kind !== "email", offered: Mod[] = [], blocked: string[] = [];
  const [books, exp] = own ? await Promise.all([chronicleFor(db, profile, lang), expensesFor(db, profile)]) : [null, null];
  const consent = !!exp?.add && await hasConsent(db, profile.id);
  if (books === "plan") offered.push("chron");
  if (exp && !consent) offered.push("expenses");
  const files = !!input.images?.length || !!input.pdfs?.length;
  const ttAllowed = own && input.timetable && files ? await timetableFor(db, profile) : null;
  if (ttAllowed !== null) offered.push("timetable");
  let timetable = false;
  const chron = books && books !== "plan" ? { books: books.books, on: (r: FoundChron[]) => { chronFound = r; } } : undefined;
  const expenses = consent ? { cats: await ownCats(db, profile.id), on: (r: FoundExpense[]) => { spent = r; } } : undefined;
  // Písemky a domácí úkoly jdou k hodinám v Rozvrhu, když ho aspoň jedno dítě má; jinak zůstanou obyčejným úkolem
  const tables = own && await timetableFor(db, profile) ? await workTables(db, profile.id) : [];
  let workFound: FoundWork[] = [];
  const work = tables.length ? { kids: tables.map((x) => ({ id: x.id, name: x.kid.name, subjects: x.subjects })), on: (r: FoundWork[]) => { workFound = r; } } : undefined;
  // Návyky: „dnes jsem cvičil“ se zapíše k návyku, který už si člověk založil, „návyk cvičit třikrát týdně“ založí nový
  const habitSet = own && !input.target ? await habitsFor(db, profile as Profile & { email?: string }, self, kids, todayIn(profile.tz)) : null;
  const habitList = habitSet && habitSet !== "plan" ? habitSet.list : null;
  if (habitSet === "plan") offered.push("habits");
  let habitFound: FoundHabit[] = [], habitNew: RawHabit[] = [];
  const habits = habitList ? { list: habitList.map((h) => ({ id: h.id, name: h.name, kind: isAvoid(h) ? "avoid" : h.kind, unit: h.unit, childId: h.child_id })), on: (r: FoundHabit[], created: RawHabit[]) => { habitFound = r; habitNew = created; } } : undefined;
  // Narozeniny, nápady na dárky, nemoc, Hlídač termínů a Kapesné (lib/own-server.ts) a odškrtnutí úkolu
  const setup = own && kids.length ? await ownFor(db, profile, scope, kids) : null;
  let ownRaw: OwnRaw = {}, doneFound: { id: string }[] = [];
  if (setup) offered.push(...setup.offer);
  const offer = offered.length ? { mods: offered, on: (m: Mod[]) => { for (const x of m) if (x === "timetable" && ttAllowed) timetable = true; else blocked.push(x === "timetable" ? "tt.needPlan" : x === "docs" ? "hl.needPlan" : x === "habits" ? "hb.needPlan" : x === "chron" ? "kr.plan" : exp?.add ? "ex.needOk" : "ex.plan"); } } : undefined;
  const target = own ? input.target : undefined;
  // Vybraný modul účet nemá nebo ještě nedal souhlas: nic se nečte ani nestrhne, aplikace řekne proč
  const cannot = target === "chron" && !chron ? (books === "plan" ? "kr.plan" : "kr.saveFail")
    : target === "expenses" && !consent ? (exp?.add ? "ex.needOk" : "ex.plan") : target === "work" && !work ? "tt.workFail" : "";
  if (cannot) return { items: [], direct: [], review: [], same: [], updated: [], kids, blocked: [cannot] };
  // Účtenka nebo faktura poslaná do Výdajů patří mezi účtenky a předplatné, Výdaje je počítají odtamtud
  const mods = !target ? { onReceipts, onSubs, car, chron, expenses, work, habits, offer, ...(setup ? { own: { mods: setup.mods, pocket: setup.pocket, on: (o: OwnRaw) => { ownRaw = o; } }, onDone: (d: { id: string }[]) => { doneFound = d; } } : {}) }
    : target === "chron" ? { chron } : target === "car" ? { car } : target === "work" ? { work } : target === "expenses" ? { expenses, ...(files ? { onReceipts, onSubs } : {}) } : {};
  const items = (await extractItems({ kids, text: input.text, note: [note, mailNote].filter(Boolean).join("\n"), images: input.images, pdfs: input.pdfs, events, lang, model, meter, tz: profile.tz, target, ...mods }))
    .filter((i) => (i.action && i.action !== "new") || !isOfficialHoliday(i));
  // Školní systémy (Bakaláři, EduPage, Škola OnLine, Twigsee) se stahují samy, Lojzík se u nich strhne, jen když AI najde něco nového (níže)
  const school = ["bakalari", "edupage", "skolaonline", "twigsee"].includes(input.kind);
  let usage = school ? null : await spendLojzik(db, profile.id, { kind: input.kind, label: input.label, meter, noBonus: paid });
  // Propojený účet (Bakaláři, EduPage, Škola OnLine, Twigsee): pro koho rozhodla AI; kde nikoho neurčila, doplníme člena z propojení.
  if (owner) for (const i of items) ownPersonal(i, owner, kids, input.text || "");
  if (linked) for (const i of items) { assignToLink(i, linked, kids); (i as Found & { linked?: boolean }).linked = true; }
  const today0 = todayIn(profile.tz);
  const mineOwn = setup ? splitOwn(ownRaw, setup, kids, self || kids[0].id, today0, lang) : null, ownN = mineOwn ? ownCount(mineOwn.put) : 0;
  const ownPlaces: Place[] = [], asks = mineOwn?.asks || [];
  if (mineOwn) items.push(...mineOwn.items);
  // Hotové jen to, co rodič vidí mezi uloženými (doneFound už je z nich)
  if (doneFound.length) {
    const d = await saveDone(db, profile.id, doneFound.filter((x) => byId.has(x.id)), today0);
    if (d.place.n) ownPlaces.push(d.place);
    // Zaplacený úkol se ve Výdajích počítá sám
    spent = spent.filter((x) => x.income || !d.paid.includes(x.amount));
  }
  // Útrata, kterou už nese účtenka, předplatné nebo záznam auta, by se ve Výdajích počítala dvakrát
  spent = spent.filter((x) => ![...found.map((r) => r.total), ...foundSubs.map((s) => s.amount), ...carFound.map((c) => c.price)].includes(x.amount));
  let savedChron: IngestResult["chron"], savedSpent: IngestResult["expenses"], failed: unknown;
  if (chronFound.length && books && books !== "plan") {
    try { savedChron = await saveChronEntries(db, profile.id, chronFound, books, input.images || []); }
    catch (e) { failed = e; blocked.push("kr.saveFail"); console.error(e instanceof Error ? e.message : e); }
  }
  if (spent.length) {
    try { savedSpent = await saveFound(db, profile, spent); }
    catch (e) { failed = e; blocked.push("ex.saveFail"); console.error(e instanceof Error ? e.message : e); }
  }
  let savedWork: IngestResult["work"], workAsk: IngestResult["workAsk"];
  if (workFound.length) {
    try {
      const w = await saveNotes(db, tables, workFound, todayIn(profile.tz), lang, String(profile.district || ""));
      if (w.n) savedWork = { n: w.n, kid: w.kid, day: w.day };
      // Neví se čí nebo na kdy: ať se to neztratí, je to zatím úkol ke kontrole
      for (const x of w.ask) {
        const i = workTask(x, lang);
        items.push(i);
        (workAsk ||= []).push({ ...x, id: i.id });
      }
    } catch (e) { failed = e; blocked.push("tt.workFail"); console.error(e instanceof Error ? e.message : e); }
  }
  let savedHabits: IngestResult["habits"];
  if (habitFound.length && habitList) {
    try { savedHabits = await saveHabitDays(db, profile.id, habitList, habitFound); }
    catch (e) { failed = e; blocked.push("hb.saveFail"); console.error(e instanceof Error ? e.message : e); }
  }
  if (habitNew.length && habitSet && habitSet !== "plan") {
    try {
      const c = await createHabits(db, profile.id, habitNew, { ...habitSet, self: self || kids[0]?.id || "", kids, today: today0, lang });
      if (c.place) ownPlaces.push(c.place);
      blocked.push(...c.blocked);
    } catch (e) { failed = e; blocked.push("hb.saveFail"); console.error(e instanceof Error ? e.message : e); }
  }
  const mine = { chron: savedChron, expenses: savedSpent, work: savedWork, habits: savedHabits, ...(workAsk ? { workAsk } : {}), ...(ownPlaces.length ? { own: ownPlaces } : {}), ...(asks.length ? { asks } : {}), ...(blocked.length ? { blocked } : {}), ...(timetable ? { timetable } : {}) };
  // Nic jiného ve zprávě není a uložení selhalo: ať to jde zkusit znovu
  if (failed && !ownPlaces.length && !ownN && !savedChron && !savedSpent && !savedWork && !savedHabits && !items.length && !found.length && !foundSubs.length && !carFound.length) throw failed;
  const empty = { ...mine, items, direct: [], review: [], same: [], updated: [], kids, ...(usage ? { usage } : {}) };
  if (!items.length && !found.length && !foundSubs.length && !carFound.length && !ownN) return empty;

  // Co už v kalendáři je, se neuloží znovu. Uložené položce jen doplníme odkaz na zdroj, když ho nemá.
  const same = items.filter((i) => i.action === "same" && byId.has(i.matchId));
  const rest = items.filter((i) => !same.includes(i));
  if (school && rest.length) usage = await spendLojzik(db, profile.id, { kind: input.kind, label: input.label, meter });
  const needSource = rest.length > 0 || ownN > 0 || found.length > 0 || foundSubs.length > 0 || carFound.some((c) => c.kind !== "km") || same.some((i) => !byId.get(i.matchId)?.source_id);
  // Zdroj s účtenkou se nešifruje klíčem v zařízení: musí ho otevřít celá rodina kdekoli i za dva roky (uživatel 15. 12.)
  const sourceId = needSource ? await saveSource(db, profile.id, input.kind, input.label, input.text || "", input.note || "", input.files || [], found.length > 0 || foundSubs.length > 0) : null;
  const from = sourceId ? { sourceId } : {};
  if (usage && sourceId) await db.from("ai_usage").update({ source_id: sourceId }).eq("id", usage);
  if (sourceId) {
    const ids = same.filter((i) => !byId.get(i.matchId)?.source_id).map((i) => i.matchId);
    if (ids.length) await db.from("items").update({ source_id: sourceId }).in("id", ids);
  }
  if (mineOwn && setup && ownN) {
    const o = await saveOwn({ db, profile, scope, kids, self, today: today0, lang, label: input.label, sourceId, setup, review: captureMode("udalost") === "direct" ? "" : mark("new") }, mineOwn.put);
    ownPlaces.push(...o.places);
    blocked.push(...o.blocked);
    // Výsledek výš vznikl dřív, než se ukládalo
    const late = { ...(ownPlaces.length ? { own: ownPlaces } : {}), ...(blocked.length ? { blocked } : {}) };
    Object.assign(mine, late); Object.assign(empty, late);
  }
  let receipts: FoundReceipt[] | undefined;
  let receiptDuplicates: FoundReceipt[] | undefined;
  if (found.length) {
    const owner = kids.some((k) => k.id === self) ? self : kids[0]?.id || "";
    const today = todayIn(profile.tz);
    const result = await saveReceipts(db, profile.id, found, sourceId, owner, today, lang, captureMode("receipt"), scope);
    receipts = result.saved.length ? result.saved : undefined;
    receiptDuplicates = result.duplicates.length ? result.duplicates : undefined;
  }
  let subs: FoundSub[] | undefined;
  if (foundSubs.length) {
    const owner = kids.some((k) => k.id === self) ? self : kids[0]?.id || "";
    const today = todayIn(profile.tz);
    const saved = await saveSubs(db, profile.id, foundSubs, sourceId, owner, today, lang, captureMode("sub"), items.filter((i) => i.kind === "pay" && i.date).map((i) => i.date));
    if (saved.length) subs = saved;
  }
  let cars: number | undefined;
  if (carFound.length && carList) {
    cars = (await saveCarEntries(db, profile.id, carFound, carList, sourceId, captureMode("car"))) || undefined;
  }
  if (!rest.length) return { ...empty, same, receipts, receiptDuplicates, subs, cars, ...from };

  // Každý typ se podle nastavení uloží bez tečky, s tečkou, nebo se zařadí ke schválení.
  const auto: string[] = school ? [] : autoTypes;
  const now = Date.now();
  // Co už v kalendáři je, se samo neuloží: počká na kontrolu, kde se rodič ukáže varování
  const dates = [...new Set(rest.map((i) => i.date).filter(Boolean))];
  const loadExisting = async (withPrivacy: boolean) => {
    const cols = withPrivacy ? "child_id,due_date,title,type,user_id,is_private" : "child_id,due_date,title,type";
    const r = await inScope(db.from("items").select(cols), scope, "child_id").in("due_date", dates);
    return { rows: (r.data || []) as unknown as Row[], error: r.error };
  };
  let old = dates.length ? await loadExisting(true) : { rows: [] as Row[], error: null };
  if (missingPrivateColumn(old.error) && dates.length) old = await loadExisting(false);
  const existing = old.rows.filter((r) => !privateToOtherUser(r, profile.id))
    .map((r) => ({ childId: r.child_id || "", date: r.due_date || "", title: r.title || "", type: r.type }));
  const fresh = rest.filter((i) => i.action === "new" || !byId.has(i.matchId));
  fresh.forEach((i) => { i.action = "new"; i.matchId = ""; });

  // Kontrola později (sloupec items.review): uložené položky dostanou značku ke kontrole.
  // Zrušení nic nemaže, jen označí uložený záznam; smaže ho až rodič.
  // Ze školních systémů (Bakaláři, EduPage, Škola OnLine, Twigsee) přijde hodně věcí a ne všechny rodič chce: nic se neuloží,
  // dokud to neschválí (karta „Našel jsem N věcí“). Ostatní typy následují vlastní nastavení.
  if (!school && kids.length && !(await db.from("items").select("review").limit(1)).error) {
    const who = kids.some((k) => k.id === self) ? self : kids[0].id;
    const direct: Found[] = [], updated: Found[] = [], review: Found[] = [];
    const approval = fresh.filter((i) => !school && captureMode(i.type) === "approval");
    const stored = fresh.filter((i) => !approval.includes(i));
    if (input.unverified) approval.push(...rest.filter((i) => i.action !== "new" && byId.has(i.matchId)));
    const changes = input.unverified ? [] : rest;
    const certainDirect = stored.filter((i) => auto.includes(i.type) && isCertain(i) && !findDup(i, existing));
    const rows = stored.map((i) => {
      // Kde není poznat, pro koho to je, patří záznam tomu, kdo ho zadal („Já“), bez upozornění
      const it = { ...i, childId: i.childId || (i.forParents || i.forKids ? "" : who) };
      return { ...toRow(it, profile.id, input.label, sourceId, now, L.untitled),
        review: findDup(it, existing) ? mark("dup") : certainDirect.includes(i) ? "" : mark("new", i.uncertain) };
    });
    if (rows.length) {
      // Řádky mají různé sloupce (for_parents jen u některých): chybějící sloupec = výchozí hodnota, ne null
      const r = await db.from("items").insert(rows, { defaultToNull: false });
      if (r.error) {
        console.error("ingest save failed", r.error.message);
        const queued = await db.from("inbox").insert({ user_id: profile.id, source: input.label, items: fresh, approval: true, ...(sourceId ? { source_id: sourceId } : {}) });
        if (queued.error) throw new Error("ingest fallback inbox failed: " + queued.error.message);
        review.push(...fresh);
      } else direct.push(...stored);
    }
    if (!review.length && approval.length) {
      const r = await db.from("inbox").insert({ user_id: profile.id, source: input.label, items: approval, approval: true, ...(sourceId ? { source_id: sourceId } : {}) });
      if (r.error) throw new Error("approval inbox insert failed: " + r.error.message);
      review.push(...approval);
    }
    for (const i of changes.filter((x) => x.action === "update" && byId.has(x.matchId))) {
      const id = await applyUpdate(db, i, byId.get(i.matchId)!, profile.id, input.label, sourceId, now, L.untitled);
      if (!id) continue;
      await db.from("items").update({ review: mark("change", i.change) }).eq("id", id);
      updated.push(i);
    }
    for (const i of changes.filter((x) => x.action === "cancel" && byId.has(x.matchId))) {
      const row = byId.get(i.matchId)!;
      const occ = isRepeat(row.repeat_rule) && i.occurrence ? i.occurrence : "";
      const r = await db.from("items").update({ review: mark("cancel", i.change, occ) }).eq("id", row.id);
      if (!r.error) review.push(i);
    }
    const needsCheck = certainDirect.length < stored.length || updated.length > 0
      || rest.some((i) => i.action === "cancel" && byId.has(i.matchId));
    return { items, direct, review, same, updated, kids, receipts, receiptDuplicates, subs, cars, ...from, ...mine, ...(usage ? { usage } : {}), needsCheck };
  }

  // Kde není poznat, pro koho to je, patří záznam tomu, kdo ho zadal („Já“)
  if (!school && kids.some((k) => k.id === self)) for (const i of fresh) if (!i.childId && !i.forParents && !i.forKids) i.childId = self;
  let direct = fresh.filter((i) => auto.includes(i.type) && isCertain(i) && !findDup(i, existing));
  // Změnu uložené položky provedeme rovnou za stejných podmínek. Zrušení vždy potvrdí rodič.
  const updated: Found[] = [];
  for (const i of rest.filter((x) => x.action === "update" && byId.has(x.matchId))) {
    if (!auto.includes(i.type) || !isCertain(i)) continue;
    if (await applyUpdate(db, i, byId.get(i.matchId)!, profile.id, input.label, sourceId, now, L.untitled)) updated.push(i);
  }
  let review = rest.filter((i) => !direct.includes(i) && !updated.includes(i));
  if (direct.length) {
    const r = await db.from("items").insert(direct.map((i) => toRow(i, profile.id, input.label, sourceId, now, L.untitled)), { defaultToNull: false });
    if (r.error) { console.error("ingest auto save failed", r.error.message); review = [...direct, ...review]; direct = []; }
  }
  if (review.length) {
    const approval = review.filter((i) => i.action !== "new" || captureMode(i.type) === "approval");
    const legacy = review.filter((i) => !approval.includes(i));
    if (legacy.length) {
      const r = await db.from("inbox").insert({ user_id: profile.id, source: input.label, items: legacy, ...(sourceId ? { source_id: sourceId } : {}) });
      if (r.error) throw new Error("inbox insert failed: " + r.error.message);
    }
    if (approval.length) {
      const r = await db.from("inbox").insert({ user_id: profile.id, source: input.label, items: approval, approval: true, ...(sourceId ? { source_id: sourceId } : {}) });
      if (r.error) throw new Error("approval inbox insert failed: " + r.error.message);
    }
  }
  return { items, direct, review, same, updated, kids, receipts, receiptDuplicates, subs, cars, ...from, ...mine, ...(usage ? { usage } : {}) };
}

/** Písemka jako obyčejný úkol, když se nepozná, do čího rozvrhu patří */
const workTask = (w: FoundWork, lang: ReturnType<typeof normLang>): Found => ({
  id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4), parentId: "", type: "ukol",
  title: (dictText(lang, w.k === "test" ? "tt.test" : "tt.hw") + (w.s ? ": " + w.s : "")).slice(0, 140), date: w.d, time: "", endDate: "", endTime: "", place: "",
  childId: w.kid, forParents: false, note: w.x.slice(0, 240), uncertain: w.kid ? dictText(lang, "review.noDate") : dictText(lang, "tt.workWho"),
  repeat: "", until: "", action: "new", matchId: "", change: "", occurrence: "", kind: "", remind: "",
});

/** Značka ke kontrole: druh[@datum][:text] (stejně jako v aplikaci, lib/aloiz-app.js parseReview). */
const mark = (k: string, text?: string, occ?: string) =>
  k + (occ ? "@" + occ : "") + (text ? ":" + String(text).replace(/\s+/g, " ").trim().slice(0, 300) : "");

/** Provede změnu uložené položky (přesun, jiné místo...). U jednoho termínu opakované akce ho vynechá a založí samostatnou položku.
 *  Vrací id záznamu, který se změnil nebo vznikl, nebo false. */
async function applyUpdate(db: Db, i: Found, row: Row, userId: string, label: string, sourceId: string | null, now: number, untitled: string) {
  // Původní podoba, ať jde změna vrátit (Ke kontrole > Vrátit původní); bez soubeh-a-email.sql sloupec prev není
  const { data: full } = await db.from("items").select("*").eq("id", row.id).maybeSingle();
  if (!full) return false;
  const keepPrev = "prev" in full, before = /^change/.test(full.review || "") ? full.prev?.was : null;
  const plan = planChange(i, rowShape(row));
  if (plan.patch) {
    const p = plan.patch;
    const upd = {
      title: p.title, due_date: p.date, due_time: p.time, place: p.place, note: p.note, child_id: p.childId || null,
      ...(p.endDate || p.endTime || row.end_date || row.end_time ? { end_date: p.endDate, end_time: p.endTime } : {}),
      ...(p.until ? { repeat_until: p.until } : {}), ...(sourceId ? { source_id: sourceId } : {}),
    };
    const was = Object.fromEntries([...Object.keys(upd), "for_parents", "for_kids"].filter((k) => k in full).map((k) => [k, full[k]]));
    const prev = keepPrev ? { review: mark("change", i.change), prev: { of: row.id, was: { ...was, ...before } } } : {};
    // Pro koho podle AI (Rodiče, Děti, Celá rodina); bez spuštěných dospeli.sql / deti-spolecne.sql jen člen
    const decided = !!(i.childId || i.forParents || i.forKids);
    let r = await db.from("items").update(decided ? { ...upd, ...prev, for_parents: !!p.forParents, for_kids: !!p.forKids } : { ...upd, ...prev }).eq("id", row.id);
    if (r.error && decided) r = await db.from("items").update({ ...upd, ...prev }).eq("id", row.id);
    if (r.error) { console.error("ingest update failed", r.error.message); return false; }
  }
  if (plan.skip) {
    const r = await db.from("items").update({ skip_dates: [...new Set([...(row.skip_dates || []), plan.skip])] }).eq("id", row.id);
    if (r.error) { console.error("ingest skip failed", r.error.message); return false; }
  }
  if (plan.add) {
    const a = plan.add;
    const added: Row = toRow({ ...i, ...a, id: i.id, type: row.type === "donest" ? "ukol" : row.type, repeat: "", until: "" }, userId, label, sourceId, now, untitled);
    const r = await db.from("items").insert(keepPrev ? { ...added, review: mark("change", i.change), prev: { of: row.id, was: { skip_dates: full.skip_dates || [] } } } : added);
    if (r.error) { console.error("ingest add failed", r.error.message); return false; }
    if (plan.patch || plan.skip) await markAuthor(db, row.id as string, userId, "edited");
    return i.id;
  }
  if (plan.patch || plan.skip) await markAuthor(db, row.id as string, userId, "edited");
  return row.id as string;
}

function toRow(i: Found, userId: string, label: string, sourceId: string | null, now: number, untitled: string) {
  return {
    id: i.id, user_id: userId, child_id: i.childId || null, type: i.type, title: i.title || untitled,
    // Úkol pro rodiče jen když je: bez spuštěného dospeli.sql se uloží ke kontrole
    ...(i.forParents ? { for_parents: true } : {}),
    ...(i.forKids ? { for_kids: true } : {}),
    due_date: i.date, due_time: i.time, place: i.place, note: i.note, done: false, source: label,
    repeat_rule: i.repeat, repeat_until: i.until, skip_dates: [], created_ms: now, parent_id: i.parentId, source_id: sourceId,
    // Platba a podpis jen když jsou: bez spuštěného platby-podpisy.sql se položka uloží ke kontrole
    ...(i.kind ? { kind: i.kind } : {}), ...(i.pay ? { pay: i.pay } : {}),
    // Upozornění předem, když o něj zdroj žádal (jinak výchozí podle nastavení)
    ...(i.remind ? { remind: i.remind } : {}),
    // Konec akce jen když je: bez spuštěného do-kdy.sql se vícedenní akce uloží ke kontrole
    ...(i.endDate || i.endTime ? { end_date: i.endDate || "", end_time: i.endTime || "" } : {}),
  };
}

/** Uloží původní zprávu a přílohy, aby se rodič mohl ke zdroji vrátit. Když to nejde, vrátí null a pokračuje se bez něj.
 *  Má-li uživatel v zařízení klíč (lib/source-seal.ts), uloží se text, poznámka i soubory jen zašifrované jeho klíčem. */
export async function saveSource(db: Db, userId: string, kind: string, label: string, body: string, note: string, files: SourceFile[], keepOpen = false) {
  try {
    const text = { body: body.slice(0, 60000), note: note.slice(0, 4000), names: files.map((f) => (f.name || "").slice(0, 120)) };
    // keepOpen (účtenka): bez šifrování klíčem v zařízení, značka keep_open zabrání pozdějšímu zašifrování v apce
    const seal = keepOpen ? null : sealSource(await sealKeys(db, userId), text);
    const row: Record<string, unknown> = { user_id: userId, kind, label, note: seal ? "" : text.note, body: seal ? "" : text.body, ...(seal ? { enc: seal.enc } : {}) };
    let ins = await db.from("sources").insert(keepOpen ? { ...row, keep_open: true } : row).select("id").single();
    if (ins.error && keepOpen) ins = await db.from("sources").insert(row).select("id").single(); // bez spuštěného uctenky.sql
    const { data, error } = ins;
    if (error || !data) { console.error("ingest source failed", error?.message); return null; }
    const stored: { path: string; type: string; name: string; enc?: 1 }[] = [];
    for (const [k, f] of files.entries()) {
      const ext = seal ? "enc" : f.type === "application/pdf" ? "pdf" : f.type.split("/")[1] || "bin";
      const path = `${userId}/${data.id}/${k + 1}.${ext}`;
      const up = seal
        ? await db.storage.from("sources").upload(path, seal.file(f.data), { contentType: "application/octet-stream" })
        : await db.storage.from("sources").upload(path, f.data, { contentType: f.type });
      if (!up.error) stored.push(seal ? { path, type: f.type, name: "", enc: 1 } : { path, type: f.type, name: text.names[k] });
    }
    if (stored.length) await db.from("sources").update({ files: stored }).eq("id", data.id);
    return data.id as string;
  } catch (e) {
    console.error("ingest source failed", e instanceof Error ? e.message : e);
    return null;
  }
}

/** Členové, kteří jsou připojení dospělí s plným přístupem (druhý rodič). Chůva nebo babička s přístupem jen ke čtení ne. */
async function adultMembers(db: Db, scope: Awaited<ReturnType<typeof scopeOf>>): Promise<Set<string>> {
  if (scope.col !== "family_id") return new Set();
  const { data } = await db.from("family_members").select("self_child_id,role").eq("family_id", scope.val);
  return new Set(((data || []) as Row[]).filter((m) => m.self_child_id && m.role !== "read").map((m) => m.self_child_id as string));
}

/** Komu patří přeposlaný e-mail: člen rodiny, jehož účet má adresu původního adresáta (hlavní e-mail nebo další adresa
 *  v nastavení), jinak „Já“ toho, kdo e-mail přeposlal. */
async function mailOwner(db: Db, profile: Profile, scope: Awaited<ReturnType<typeof scopeOf>>, self: string, recipients: string[]): Promise<string> {
  const mine = [profile.email, ...(Array.isArray(profile.sender_emails) ? profile.sender_emails : [])].map((a) => String(a || "").toLowerCase());
  if (!recipients.length || recipients.some((a) => mine.includes(a)) || scope.col !== "family_id") return self;
  const { data } = await db.from("family_members").select("user_id,self_child_id").eq("family_id", scope.val);
  const members = ((data || []) as Row[]).filter((m) => m.user_id !== profile.id && m.self_child_id);
  if (!members.length) return self;
  const { data: profs } = await db.from("profiles").select("id,email,sender_emails").in("id", members.map((m) => m.user_id));
  for (const p of (profs || []) as Row[]) {
    const addrs = [p.email, ...(Array.isArray(p.sender_emails) ? p.sender_emails : [])].map((a) => String(a || "").toLowerCase());
    if (recipients.some((a) => addrs.includes(a))) return members.find((m) => m.user_id === p.id)!.self_child_id as string;
  }
  return self;
}
