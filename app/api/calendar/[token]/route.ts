// GET /api/calendar/<tajný-kód>: kalendář k odběru (Google, Apple, Outlook se k němu přihlásí a samy ho obnovují).
import { adminClient } from "@/lib/supabase-server";
import { normLang } from "@/lib/i18n-server";
import { accessFor, kidsAsSeenBy, inScope, scopeOf, seesMember } from "@/lib/family";
import { dictText } from "@/lib/i18n-dict";
import { allRows } from "@/lib/rows";
import { icsWhen } from "@/lib/span.js";
import { familyHolidays, holidayName, memberDistrict } from "@/lib/holidays.js";
import { isRepeat, rrule } from "@/lib/repeat.js";

type Row = {
  id: string; child_id: string | null; also_ids?: string[] | null; type: string; title: string; due_date: string; due_time: string;
  place: string; note: string; done: boolean; repeat_rule: string; repeat_until: string; skip_dates: string[]; remind?: string;
  end_date?: string; end_time?: string; parent_id?: string | null; kind?: string;
};

const esc = (s: string) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const compact = (d: string) => d.replace(/-/g, "");
// Řádky delší než 75 bajtů se podle normy zalamují
function fold(line: string) {
  const out: string[] = []; let cur = "";
  for (const ch of line) { if (Buffer.byteLength(cur + ch) > 73) { out.push(cur); cur = " " + ch; } else cur += ch; }
  out.push(cur); return out.join("\r\n");
}

const TZ_BLOCK = [
  "BEGIN:VTIMEZONE", "TZID:Europe/Prague",
  "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
  "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
  "END:VTIMEZONE",
];

// Odběr si může vybrat jen události, jen úkoly, nebo oboje (každý vlastní odkaz, ať jdou v kalendáři obarvit zvlášť).
// <kód>.ics = oboje (staré odkazy), <kód>-events.ics = jen události (+ prázdniny), <kód>-tasks.ics = jen úkoly.
type Part = "all" | "events" | "tasks";
const CAL_NAME: Record<string, { events: string; tasks: string }> = {
  cs: { events: "Události", tasks: "Úkoly" }, sk: { events: "Udalosti", tasks: "Úlohy" },
  en: { events: "Events", tasks: "To-dos" }, pl: { events: "Wydarzenia", tasks: "Zadania" },
  de: { events: "Termine", tasks: "Aufgaben" }, es: { events: "Eventos", tasks: "Tareas" },
  fr: { events: "Événements", tasks: "À faire" }, it: { events: "Eventi", tasks: "Da fare" }, pt: { events: "Eventos", tasks: "Tarefas" },
  tr: { events: "Etkinlikler", tasks: "Yapılacaklar" }, ar: { events: "الأحداث", tasks: "المهام" },
  hi: { events: "कार्यक्रम", tasks: "काम" }, id: { events: "Acara", tasks: "Tugas" }, vi: { events: "Sự kiện", tasks: "Việc cần làm" },
  uk: { events: "Події", tasks: "Завдання" },
};
// Úkol má v názvu zaškrtávací políčko, ať se pozná od události i ve společném kalendáři
const TASK_MARK = "☐ ";

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const m = token.replace(/\.ics$/, "").match(/^([a-f0-9]{20,64})(?:-(events|tasks))?$/);
  if (!m) return new Response("not found", { status: 404 });
  const clean = m[1];
  const part: Part = (m[2] as Part) || "all";
  if (!/^[a-f0-9]{20,64}$/.test(clean)) return new Response("not found", { status: 404 });
  const db = adminClient();
  const { data: profile } = await db.from("profiles").select("*").eq("feed_token", clean).maybeSingle();
  if (!profile) return new Response("not found", { status: 404 });

  const scope = await scopeOf(db, profile.id);
  const [{ data: kids }, all, acc] = await Promise.all([
    inScope(db.from("children").select("*"), scope, "id"),
    allRows<Row & { is_private?: boolean }>((a, b) => inScope(db.from("items").select("*"), scope, "child_id").neq("due_date", "").order("id").range(a, b)),
    accessFor(db, profile.id),
  ]);
  const items = all.filter((i) => !i.is_private && seesMember(acc, i.child_id, i.also_ids));
  const lang = normLang(profile.lang);
  const name = new Map((await kidsAsSeenBy(db, profile.id, (kids || []) as { id: string; name: string }[], lang)).map((k) => [k.id, k.name]));
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  // Prázdniny a svátky podle okresu školy
  const base = String(profile.district || "");
  const own = new Map(((kids || []) as { id: string; district?: string }[]).map((k) => [k.id, String(k.district || "")]));
  const districtOf = (id: string | null) => memberDistrict(base, id ? own.get(id) || "" : "");
  const today = new Date().toISOString().slice(0, 10);
  const shift = (d: string, n: number) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const to = shift(today, 400);
  // Jarní prázdniny podle okresu dětí, které ho mají zadaný, a podle výchozího okresu z Nastavení
  const withOwn = ((kids || []) as { id: string; name: string }[]).filter((k) => own.get(k.id))
    .map((k) => ({ name: name.get(k.id) || k.name, district: districtOf(k.id) }));
  const holidays = part === "tasks" ? [] : familyHolidays(shift(today, -30), to, base, [...withOwn, { name: "", district: memberDistrict(base, "") }]).map((x) => [
    "BEGIN:VEVENT", "UID:" + x.id + "@aloiz", "DTSTAMP:" + stamp, ...icsWhen(x.date, "", x.endDate, ""),
    fold("SUMMARY:" + esc(holidayName(x.key, lang) + (x.who ? " (" + x.who + ")" : ""))), "TRANSP:TRANSPARENT", "END:VEVENT"].join("\r\n"));

  // Nemoc (celodenní záznam z okna Nemocné dítě) do odebíraného kalendáře neposíláme, jen by ho zaplevelila
  const events = ((items || []) as Row[]).filter((it) => !(it.type !== "udalost" && it.done) && it.kind !== "sick")
    .filter((it) => part === "all" || (part === "events") === (it.type === "udalost")).map((it) => {
    const kid = [it.child_id, ...(it.also_ids || [])].filter((x, k, a) => !!x && a.indexOf(x) === k).map((id) => name.get(id as string)).filter(Boolean).join(", ");
    const prefix = it.type === "udalost" ? "" : TASK_MARK; // dřívější „donest“ je teď úkol
    const lines = ["BEGIN:VEVENT", "UID:" + it.id + "@aloiz", "DTSTAMP:" + stamp];
    // Vícedenní akce (škola v přírodě) jako jeden rozsah od–do, úkoly jen v den termínu
    const ev = it.type === "udalost";
    lines.push(...icsWhen(it.due_date, it.due_time, ev ? it.end_date || "" : "", ev ? it.end_time || "" : ""));
    if (isRepeat(it.repeat_rule)) {
      lines.push("RRULE:" + rrule(it.repeat_rule, it.due_date) + (it.repeat_until ? ";UNTIL=" + compact(it.repeat_until) + (it.due_time ? "T225959Z" : "") : ""));
      for (const s of it.skip_dates || []) {
        lines.push(it.due_time ? "EXDATE;TZID=Europe/Prague:" + compact(s) + "T" + it.due_time.replace(":", "") + "00" : "EXDATE;VALUE=DATE:" + compact(s));
      }
    }
    // Podržený termín (Najít volno) je v odebíraném kalendáři předběžný
    const hold = ev && it.kind === "hold";
    lines.push(fold("SUMMARY:" + esc(prefix + (kid ? kid + ": " : "") + it.title + (hold ? " (" + dictText(lang, "free.low") + ")" : ""))));
    if (hold) lines.push("STATUS:TENTATIVE");
    if (it.place) lines.push(fold("LOCATION:" + esc(it.place)));
    if (it.note) lines.push(fold("DESCRIPTION:" + esc(it.note)));
    // Připomínka: podle položky, jinak u akce s časem podle nastavení (výchozí hodinu předem), u celodenních večer předtím (18:00)
    // Může jich být víc: remind "1440,60" = den a hodinu předem
    const r = (it.remind || "").trim();
    const own = r.split(",").map((x) => x.trim()).filter((x) => /^-?\d+$/.test(x)).map(Number);
    const def = it.due_time ? (profile.event_lead ?? 60) || null : 360;
    const leads = r === "off" ? [] : own.length ? [...new Set(own)] : def !== null ? [def] : [];
    for (const lead of leads) {
      const trig = (lead >= 0 ? "-PT" : "PT") + Math.abs(lead) + "M";
      lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:" + trig, fold("DESCRIPTION:" + esc(it.title)), "END:VALARM");
    }
    lines.push("END:VEVENT");
    return lines.join("\r\n");
  });

  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Aloiz//CS", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    fold("X-WR-CALNAME:" + esc(part === "all" ? "Aloiz" : "Aloiz · " + (CAL_NAME[lang] || CAL_NAME.en)[part])), "X-WR-TIMEZONE:Europe/Prague", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H",
    ...TZ_BLOCK, ...events, ...holidays, "END:VCALENDAR"].join("\r\n") + "\r\n";

  return new Response(body, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store", "Content-Disposition": 'inline; filename="aloiz' + (part === "all" ? "" : "-" + part) + '.ics"' },
  });
}
