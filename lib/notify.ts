// Ranní souhrn, večerní „připravit na zítra“ a připomínky položek.
// Čisté funkce bez databáze, aby šly snadno vyzkoušet. Texty podle jazyka rodiče (lib/i18n-server.ts).
import { safeTz } from "./tz.js";
import { S, dayCode, normLang, typePrefix, type Lang } from "./i18n-server";
import { money } from "./pay.js";
import { isRepeat, occurrences } from "./repeat.js";

export type Kid = { id: string; name: string; self?: boolean };
export type Item = {
  id: string; user_id?: string; remind_user_id?: string | null; child_id: string | null; also_ids?: string[] | null; type: string; title: string; due_date: string; due_time: string;
  is_private?: boolean;
  place: string; done: boolean; repeat_rule: string; repeat_until: string; skip_dates: string[] | null; remind?: string | null;
  kind?: string | null; pay?: { amount?: number; currency?: string } | null; done_dates?: string[] | null; parent_id?: string | null;
  end_date?: string | null; created_ms?: number | null; edited_at?: string | null;
};
export type Settings = {
  morning_on?: boolean; morning_time?: string; evening_on?: boolean; evening_time?: string;
  event_lead?: number; tz?: string; lang?: string | null;
  pending_on?: boolean; pending_time?: string; weekly_on?: boolean; weekly_time?: string;
};
/** Čeho se upozornění týká, ať jde odložit nebo rovnou odškrtnout: i = připomínka záznamu, p = nevyřízené den před akcí, h = návyk. */
export type NoteAct = { kind: "i" | "p" | "h"; item: string; occ: string; task: boolean };
export type Note = { key: string; title: string; body: string; tag: string; url?: string; act?: NoteAct };

/** Odkaz z upozornění: otevře v aplikaci okno Kdy ti to mám připomenout? */
const actUrl = (a: NoteAct) => "/?odlozit=" + encodeURIComponent(a.item) + "&den=" + a.occ + (a.kind === "p" ? "&hlidani=1" : a.kind === "h" ? "&navyk=1" : "");
const withAct = (n: Note, act: NoteAct): Note => ({ ...n, act, url: actUrl(act) });

/** Odložené upozornění je řádek v notify_log, jehož sent_at je čas, kdy se má poslat. Nové odložení přepíše předchozí. */
export const SNOOZE = "snooze:";
export const snoozeKey = (kind: NoteAct["kind"], item: string, occ: string) => `${SNOOZE}${kind}:${item}:${occ}`;
export function parseSnooze(key: string) {
  const m = /^snooze:([iph]):([\w-]{1,80}):(\d{4}-\d{2}-\d{2})$/.exec(key);
  return m ? { kind: m[1] as NoteAct["kind"], item: m[2], occ: m[3] } : null;
}

const pad = (n: number) => String(n).padStart(2, "0");

export function addDays(d: string, n: number) {
  const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10);
}

/** Místní datum a čas v dané časové zóně. */
export function localNow(now: Date, tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

/** Místní datum a čas (v zóně tz) převede na okamžik v ms. */
export function zonedMs(date: string, time: string, tz: string) {
  const [y, m, d] = date.split("-").map(Number); const [hh, mm] = (time || "00:00").split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const offset = (ms: number) => {
    const l = localNow(new Date(ms), tz);
    const [ly, lm, ld] = l.date.split("-").map(Number); const [lh, lmi] = l.time.split(":").map(Number);
    return Date.UTC(ly, lm - 1, ld, lh, lmi) - Math.floor(ms / 60000) * 60000;
  };
  let t = guess - offset(guess);
  t = guess - offset(t);
  return t;
}
const minutesOf = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

/**
 * Rozbalí opakované položky na jednotlivé termíny v rozsahu od–do.
 * S `span` se vícedenní akce (Do kdy) ukáže v každém svém dni (souhrny); další dny bez času začátku.
 * Bez `span` jen v první den (připomínky, hlídání), aby se nepřipomínala každý den znovu.
 */
export function expand(items: Item[], from: string, to: string, span = false) {
  const out: (Item & { occ: string })[] = [];
  for (const it of items) {
    if (!it.due_date) continue;
    const end = it.end_date || "";
    if (span && it.type === "udalost" && !isRepeat(it.repeat_rule) && end > it.due_date && end >= from && it.due_date <= to) {
      for (let d = it.due_date > from ? it.due_date : from; d <= end && d <= to; d = addDays(d, 1))
        out.push({ ...it, due_date: d, due_time: d === it.due_date ? it.due_time : "", occ: it.due_date });
      continue;
    }
    if (isRepeat(it.repeat_rule)) {
      // Opakovaný úkol se odškrtává zvlášť pro každý termín (done_dates)
      for (const d of occurrences(it.repeat_rule, it.due_date, from, to, it.repeat_until || "", it.skip_dates || []))
        out.push({ ...it, due_date: d, occ: d, done: !!it.done || (it.done_dates || []).includes(d) });
    } else if (it.due_date >= from && it.due_date <= to) out.push({ ...it, occ: it.due_date });
  }
  return out;
}

const open = (it: Item) => it.type === "udalost" || !it.done;
const byTime = (a: Item, b: Item) => (a.due_time || "99").localeCompare(b.due_time || "99");

export const LOCALE: Record<Lang, string> = { cs: "cs-CZ", en: "en-GB", sk: "sk-SK", pl: "pl-PL", de: "de-DE", es: "es-ES", fr: "fr-FR", it: "it-IT", pt: "pt-BR", tr: "tr-TR", ar: "ar-u-nu-latn", hi: "hi-IN", id: "id-ID", vi: "vi-VN", uk: "uk-UA" };
/** Částka u platby, např. „ (350 Kč)“ */
function amountOf(it: Item, lang: Lang) {
  const m = it.kind === "pay" && it.pay ? money(it.pay.amount, it.pay.currency, LOCALE[lang]) : "";
  return m ? " (" + m + ")" : "";
}

/** Jména členů pro upozornění. U přihlášeného („Já“) se jméno nepíše, je jasné, že je to pro něj. */
function names(kidList: Kid[]) {
  return new Map(kidList.map((k) => [k.id, k.self ? "" : k.name]));
}

/** Jména členů záznamu (u víc lidí všechna, „Já“ se nepíše). */
const whoOf = (it: Item, kids: Map<string, string>) =>
  [it.child_id, ...(it.also_ids || [])].filter((x, k, a) => !!x && a.indexOf(x) === k).map((id) => kids.get(id as string)).filter(Boolean).join(", ");

/** Událost na řádek: „08:00  Alži · Škola nanečisto“ (u mě bez jména). Místo se do upozornění nepíše. */
function evLine(it: Item, kids: Map<string, string>, multi: boolean, lang: Lang = "cs") {
  const kid = multi ? whoOf(it, kids) : "";
  return (it.due_time ? it.due_time + "  " : "") + (kid ? kid + " · " : "") + it.title + amountOf(it, lang);
}

/** Úkol na řádek: „· Alži: Sbalit batůžek“. */
function taskLine(it: Item, kids: Map<string, string>, multi: boolean, lang: Lang = "cs") {
  const kid = multi ? whoOf(it, kids) : "";
  return "· " + (it.due_time ? it.due_time + " " : "") + (kid ? kid + ": " : "") + it.title + amountOf(it, lang);
}

/** Nadpisy oddílů; chybí-li v jazyce, česky. */
const heads = (lang: Lang) => {
  const L = S[lang], C = S.cs;
  return { ev: L.evH || C.evH!, task: L.taskH || C.taskH!, tmr: L.tmrH || C.tmrH! };
};

/** Oddíl upozornění: nadpis velkými písmeny na vlastním řádku a pod ním každá položka na novém řádku. */
function section(head: string, lines: string[]) {
  return [head, ...lines].join("\n");
}

/** Úkoly po členech rodiny: nejdřív moje (bez jména), pak ostatní v pořadí rodiny. */
function byMember(list: Item[], kidList: Kid[], kids: Map<string, string>) {
  const order = [...kidList.map((k) => k.id), ""];
  return order.flatMap((id) => list.filter((i) => (id ? i.child_id === id : !kids.has(i.child_id || ""))));
}

/** Události a úkoly jednoho dne jako oddíly (bez data). */
function dayParts(list: Item[], kidList: Kid[], kids: Map<string, string>, multi: boolean, lang: Lang) {
  const H = heads(lang);
  const ev = list.filter((i) => i.type === "udalost");
  const todo = byMember(list.filter((i) => i.type !== "udalost"), kidList, kids);
  const parts: string[] = [];
  if (ev.length) parts.push(section(H.ev, ev.map((i) => evLine(i, kids, multi, lang))));
  if (todo.length) parts.push(section(H.task, todo.map((i) => taskLine(i, kids, multi, lang))));
  return parts;
}

/**
 * Ráno: na prvním řádku den a datum („ÚT 15.12.“, sbalené upozornění ukáže jen to),
 * pod tím UDÁLOSTI a ÚKOLY na dnešek a oddíl ZÍTRA. Vrací null, když není co hlásit.
 */
export function dayDigest(items: Item[], kidList: Kid[], day: string, lang: Lang = "cs") {
  const kids = names(kidList);
  const multi = kidList.length > 1;
  const occ = expand(items, day, addDays(day, 1), true).filter(open);
  const today = occ.filter((i) => i.due_date === day).sort(byTime);
  const tomorrow = occ.filter((i) => i.due_date === addDays(day, 1)).sort(byTime);
  const parts = dayParts(today, kidList, kids, multi, lang);
  if (tomorrow.length) {
    const ev = tomorrow.filter((i) => i.type === "udalost");
    const todo = byMember(tomorrow.filter((i) => i.type !== "udalost"), kidList, kids);
    parts.push(section(heads(lang).tmr + " " + dayCode(addDays(day, 1), lang),
      [...ev.map((i) => evLine(i, kids, multi, lang)), ...todo.map((i) => taskLine(i, kids, multi, lang))]));
  }
  return parts.length ? [dayCode(day, lang), ...parts].join("\n") : null;
}

/** Večer: na prvním řádku zítřejší den a datum, pod tím UDÁLOSTI a ÚKOLY (po členech rodiny). */
export function eveningDigest(items: Item[], kidList: Kid[], day: string, lang: Lang = "cs") {
  const kids = names(kidList);
  const multi = kidList.length > 1;
  const tm = addDays(day, 1);
  const list = expand(items, tm, tm, true).filter(open).sort(byTime);
  const parts = dayParts(list, kidList, kids, multi, lang);
  return parts.length ? [dayCode(tm, lang), ...parts].join("\n") : null;
}

/**
 * Hlídání nevyřízeného: akce zítra, ke které patří úkol, který ještě není hotový
 * („Zítra Výlet: ještě nevyřízeno“ – Zaplatit (350 Kč), Podepsat souhlas). Jedno upozornění na akci.
 */
export function pendingNotes(items: Item[], kidList: Kid[], day: string, lang: Lang = "cs"): Note[] {
  const L = S[lang];
  const kids = names(kidList);
  const tm = addDays(day, 1);
  const events = expand(items.filter((i) => i.type === "udalost"), tm, tm).sort(byTime);
  const notes: Note[] = [];
  for (const ev of events) {
    // Opakované úkoly se odškrtávají po termínech, tady hlídáme jen jednorázové
    const todo = items.filter((t) => t.type !== "udalost" && t.parent_id === ev.id && !t.done && t.repeat_rule !== "weekly"
      && (!t.due_date || t.due_date <= tm));
    if (!todo.length) continue;
    const kid = whoOf(ev, kids);
    notes.push(withAct({
      key: `pending:${ev.id}:${ev.occ}`,
      title: (kid ? kid + ": " : "") + L.pending(ev.title),
      body: [dayCode(tm, lang), ...todo.map((t) => "· " + t.title + amountOf(t, lang))].join("\n"),
      tag: "pending-" + ev.id + "-" + ev.occ,
    }, { kind: "p", item: ev.id, occ: ev.occ, task: false }));
  }
  return notes;
}

/** Nedělní přehled: na prvním řádku rozsah týdne, pod tím po dnech („PO 21.12.“) události a úkoly. Null, když se nic neděje. */
export function weekDigest(items: Item[], kidList: Kid[], day: string, lang: Lang = "cs", perDay = 4) {
  const L = S[lang];
  const kids = names(kidList);
  const multi = kidList.length > 1;
  const list = expand(items, addDays(day, 1), addDays(day, 7), true).filter(open);
  const parts: string[] = [];
  for (let n = 1; n <= 7; n++) {
    const d = addDays(day, n);
    const mine = list.filter((i) => i.due_date === d).sort(byTime);
    if (!mine.length) continue;
    const ordered = [...mine.filter((i) => i.type === "udalost"), ...mine.filter((i) => i.type !== "udalost")];
    const shown = ordered.slice(0, perDay).map((i) => (i.type === "udalost" ? evLine : taskLine)(i, kids, multi, lang));
    if (mine.length > perDay) shown.push(L.more(mine.length - perDay));
    parts.push(section(dayCode(d, lang), shown));
  }
  return parts.length ? [dayCode(addDays(day, 1), lang) + " – " + dayCode(addDays(day, 7), lang), ...parts].join("\n") : null;
}

/**
 * Kolik minut před začátkem připomenout položku. Může jich být víc (remind "1440,60" = den a hodinu předem),
 * prázdný seznam = nepřipomínat.
 */
export function leadsFor(it: Item, s: Settings): number[] {
  const r = (it.remind || "").trim();
  if (r === "off") return [];
  const own = r.split(",").map((x) => x.trim()).filter((x) => /^-?\d+$/.test(x)).map(Number);
  if (own.length) return [...new Set(own)];
  // Výchozí: jen akce s časem, podle nastavení rodiče. Celodenní pokryje ranní a večerní souhrn.
  if (!it.due_time) return [];
  const lead = s.event_lead ?? 60;
  return lead > 0 ? [lead] : [];
}

function leadText(lead: number, lang: Lang) {
  const L = S[lang];
  if (lead <= 0) return L.now;
  if (lead < 60) return L.inMin(lead);
  if (lead % 10080 === 0) return L.inUnits(lead / 10080, "week");
  if (lead % 1440 === 0) return L.inUnits(lead / 1440, "day");
  return L.inHours(Math.floor(lead / 60), lead % 60);
}

/** Celodenní položka: kdy to je, vzhledem k dnešku. */
function dayText(date: string, today: string, lang: Lang) {
  const L = S[lang];
  const n = Math.round((Date.parse(date + "T12:00:00Z") - Date.parse(today + "T12:00:00Z")) / 86400000);
  if (n <= 0) return L.today;
  if (n === 1) return L.tomorrow;
  if (n % 7 === 0) return L.inUnits(n / 7, "week");
  return L.inUnits(n, "day");
}

/** Připomínka návyku (lib/habits-server.ts), s Hotovo a Odložit jako u úkolu; done = false u druhu Nedělat, kde se jen ptá. */
export const habitNote = (id: string, day: string, key: string, title: string, body: string, done = true): Note =>
  withAct({ key, title, body, tag: "habit-" + id + "-" + day }, { kind: "h", item: id, occ: day, task: done });

/** Připomínka jednoho záznamu. */
function itemNote(it: Item & { occ: string }, key: string, body: string, kids: Map<string, string>, lang: Lang): Note {
  // Dárek: jméno je v názvu, komu záznam patří se nepíše
  const kid = it.kind === "gift" ? "" : whoOf(it, kids);
  return withAct({
    key, body,
    title: (kid ? kid + ": " : "") + (it.kind === "gift" ? "" : typePrefix(it.type, lang)) + it.title + amountOf(it, lang),
    tag: "item-" + it.id + "-" + it.occ,
  }, { kind: "i", item: it.id, occ: it.occ, task: it.type !== "udalost" });
}

/**
 * Odložené upozornění, na které právě přišel čas. Text se skládá znovu z aktuálního záznamu.
 * Null, když už není co připomínat (smazáno, mezitím hotovo).
 */
export function snoozedNote(key: string, now: Date, s: Settings, items: Item[], kidList: Kid[]): Note | null {
  const p = parseSnooze(key);
  if (!p || p.kind === "h") return null; // návyky skládá lib/habits-server.ts
  const tz = safeTz(s.tz), lang = normLang(s.lang);
  const local = localNow(now, tz);
  if (p.kind === "p") return pendingNotes(items, kidList, local.date, lang).find((n) => n.act?.item === p.item && n.act.occ === p.occ) || null;
  const src = items.find((i) => i.id === p.item);
  if (!src) return null;
  // Jednorázový záznam mohl mezitím dostat jiné datum, u opakovaného platí odložený termín
  const it = isRepeat(src.repeat_rule) ? expand([src], p.occ, p.occ)[0] : { ...src, occ: src.due_date || p.occ };
  if (!it || !open(it)) return null;
  const parts: string[] = [];
  if (it.due_date) {
    parts.push(dayCode(it.due_date, lang));
    if (it.due_time) parts.push(it.due_time);
    // Blízký začátek v minutách a hodinách, vzdálenější po dnech; po termínu už jen datum a čas
    const min = it.due_time ? Math.round((zonedMs(it.due_date, it.due_time, tz) - now.getTime()) / 60000) : NaN;
    if (min >= 0 && min < 720) parts.push(leadText(min, lang));
    else if (it.due_date > local.date || (it.due_date === local.date && !it.due_time)) parts.push(dayText(it.due_date, local.date, lang));
  }
  return itemNote(it, key, parts.join(" · ") || S[lang].today, names(kidList), lang);
}

/** Řádky z modulu Rozvrh do souhrnů (lib/timetable-server.ts): ráno dnešní změny, večer zítřek. */
export type SchoolLines = { head: string; morning: (day: string) => string[]; evening: (day: string) => string[] };
/** Připojí k souhrnu oddíl Rozvrh; když jinak není co hlásit, založí ho. */
function withSchool(body: string | null, lines: string[] | undefined, head: string, day: string, lang: Lang) {
  return lines?.length ? (body || dayCode(day, lang)) + "\n" + section(head, lines) : body;
}

/**
 * Co se má poslat právě teď. Volá se každých pár minut; okno `windowMin` pokryje zpoždění plánovače.
 * Klíče se ukládají do notify_log, takže se nic nepošle dvakrát.
 */
export function dueNotes(now: Date, s: Settings, items: Item[], kidList: Kid[], windowMin = 20, recipientId?: string, school?: SchoolLines, pocket?: SchoolLines, habits?: SchoolLines): Note[] {
  const tz = safeTz(s.tz);
  const lang = normLang(s.lang);
  const L = S[lang];
  const local = localNow(now, tz);
  const nowMin = minutesOf(local.time);
  const notes: Note[] = [];
  const kids = names(kidList);

  const inSlot = (t: string, slack: number) => { const d = nowMin - minutesOf(t); return d >= 0 && d < slack; };

  if (s.morning_on !== false && inSlot(s.morning_time || "07:00", 90)) {
    const day = withSchool(dayDigest(items, kidList, local.date, lang), school?.morning(local.date), school?.head || "", local.date, lang);
    // Den kapesného (lib/pocket-server.ts), jen ráno
    const body = withSchool(day, pocket?.morning(local.date), pocket?.head || "", local.date, lang);
    notes.push({ key: "morning:" + local.date, title: L.morning, body: body || "", tag: "morning" });
  }
  if (s.evening_on && inSlot(s.evening_time || "19:00", 90)) {
    const tm = addDays(local.date, 1);
    const day = withSchool(eveningDigest(items, kidList, local.date, lang), school?.evening(tm), school?.head || "", tm, lang);
    // Návyky, které na dnešek ještě nejsou vyplněné, jedním řádkem
    const body = withSchool(day, habits?.evening(local.date), habits?.head || "", tm, lang);
    notes.push({ key: "evening:" + local.date, title: L.evening, body: body || "", tag: "evening", url: "/?zabalit=1" });
  }

  if (s.pending_on !== false && inSlot(s.pending_time || "18:00", 90)) notes.push(...pendingNotes(items, kidList, local.date, lang));
  // Neděle (v místním čase): přehled týdne
  if (s.weekly_on !== false && new Date(local.date + "T12:00:00Z").getUTCDay() === 0 && inSlot(s.weekly_time || "18:00", 90)) {
    const body = weekDigest(items, kidList, local.date, lang);
    notes.push({ key: "weekly:" + local.date, title: L.week, body: body || "", tag: "weekly", url: "/?tyden=" + addDays(local.date, 1) });
  }

  const t = now.getTime();
  // Jak daleko dopředu hledat: podle nejdelší nastavené připomínky (klidně týdny), nejvýš rok.
  let maxLead = 0;
  for (const it of items) for (const l of leadsFor(it, s)) if (l > maxLead) maxLead = l;
  const ahead = Math.min(370, Math.max(3, Math.ceil(maxLead / 1440) + 2));
  for (const it of expand(items, addDays(local.date, -1), addDays(local.date, ahead))) {
    if (!open(it)) continue;
    const reminder = (it.remind || "").trim();
    const reminderOwner = it.remind_user_id === undefined ? it.user_id : it.remind_user_id;
    if (recipientId && reminder && reminder !== "off" && reminderOwner !== recipientId) continue;
    for (const lead of leadsFor(it, s)) {
      const fire = zonedMs(it.due_date, it.due_time || "00:00", tz) - lead * 60000;
      const late = t - fire;
      if (late < 0 || late >= windowMin * 60000) continue;
      // Záznam založený nebo upravený až po čase připomínky: dlouho zpětně se nepřipomíná
      if (late >= 20 * 60000 && Math.max(it.created_ms || 0, Date.parse(it.edited_at || "") || 0) > fire) continue;
      // Termín dárku je den před oslavou, v upozornění je den oslavy
      const day = it.kind === "gift" ? addDays(it.due_date, 1) : it.due_date;
      // Opožděné (výpadek): kolik zbývá opravdu; když už to dávno začalo, jen čas
      const left = late < 10 * 60000 || lead >= 1440 ? lead : Math.round((fire + lead * 60000 - t) / 60000);
      const when = dayCode(day, lang) + " · " + (it.due_time ? it.due_time + (left > -10 ? " · " + leadText(left, lang) : "") : dayText(day, local.date, lang));
      // Čas je v klíči, aby se po přesunutí na jinou hodinu téhož dne připomnělo znovu
      notes.push(itemNote(it, `item:${it.id}:${it.occ}:${lead}:${it.due_time}`, when, kids, lang));
    }
  }
  return notes;
}

export const _test = { pad, minutesOf };
