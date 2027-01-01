// GET /api/calendar/<tajný-kód>: kalendář k odběru (Google, Apple, Outlook se k němu přihlásí a samy ho obnovují).
import { adminClient } from "@/lib/supabase-server";
import { normLang } from "@/lib/i18n-server";
import { accessFor, kidsAsSeenBy, inScope, scopeOf, seesItem } from "@/lib/family";
import { allDictTexts, dictText } from "@/lib/i18n-dict";
import { allRows } from "@/lib/rows";
import { icsWhen } from "@/lib/span.js";
import { safeTz, todayIn, tzBlock, untilUtc } from "@/lib/tz.js";
import { familyHolidays, holidayName, memberDistrict, schoolOff } from "@/lib/holidays.js";
import { isRepeat, rrule } from "@/lib/repeat.js";
import { feedKind, feedPrefs, habitWhen } from "@/lib/feed.js";
import { habitsPaid, type Habit } from "@/lib/habits-server";
import { modsOffIn } from "@/lib/modules-off";

type Row = {
  id: string; child_id: string | null; also_ids?: string[] | null; type: string; title: string; due_date: string; due_time: string;
  place: string; note: string; done: boolean; repeat_rule: string; repeat_until: string; skip_dates: string[]; remind?: string;
  end_date?: string; end_time?: string; parent_id?: string | null; kind?: string; source?: string;
};

const esc = (s: string) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const compact = (d: string) => d.replace(/-/g, "");
// Řádky delší než 75 bajtů se podle normy zalamují
function fold(line: string) {
  const out: string[] = []; let cur = "";
  for (const ch of line) { if (Buffer.byteLength(cur + ch) > 73) { out.push(cur); cur = " " + ch; } else cur += ch; }
  out.push(cur); return out.join("\r\n");
}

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

  // Co si člověk v Nastavení vypnul. Když se volba nenačte, radši chyba: kalendář si nechá poslední stav a nic mu v něm nepřibude.
  const { data: account } = await db.auth.admin.getUserById(profile.id);
  if (!account?.user) return new Response("try again later", { status: 503, headers: { "Retry-After": "600" } });
  const on = feedPrefs(account.user.user_metadata), habitsOn = on.habits && part !== "events" && !modsOffIn(account.user.user_metadata).includes("habits");

  const scope = await scopeOf(db, profile.id);
  const [{ data: kids }, all, acc] = await Promise.all([
    inScope(db.from("children").select("*"), scope, "id"),
    allRows<Row & { is_private?: boolean }>((a, b) => inScope(db.from("items").select("*"), scope, "child_id").neq("due_date", "").order("id").range(a, b)),
    accessFor(db, profile.id),
  ]);
  const items = all.filter((i) => !i.is_private && seesItem(acc, i));
  const lang = normLang(profile.lang), tz = safeTz(profile.tz);
  const name = new Map((await kidsAsSeenBy(db, profile.id, (kids || []) as { id: string; name: string }[], lang)).map((k) => [k.id, k.name]));
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  // Prázdniny a svátky podle okresu školy
  const base = String(profile.district || "");
  const own = new Map(((kids || []) as { id: string; district?: string }[]).map((k) => [k.id, String(k.district || "")]));
  const districtOf = (id: string | null) => memberDistrict(base, id ? own.get(id) || "" : "");
  const today = todayIn(tz);
  const shift = (d: string, n: number) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const to = shift(today, 400);
  // Jarní prázdniny podle okresu dětí, které ho mají zadaný, a podle výchozího okresu z Nastavení
  const withOwn = ((kids || []) as { id: string; name: string }[]).filter((k) => own.get(k.id))
    .map((k) => ({ name: name.get(k.id) || k.name, district: districtOf(k.id) }));
  const holidays = part === "tasks" || !on.hol ? [] : familyHolidays(shift(today, -30), to, base, [...withOwn, { name: "", district: memberDistrict(base, "") }]).map((x) => [
    "BEGIN:VEVENT", "UID:" + x.id + "@aloiz", "DTSTAMP:" + stamp, ...icsWhen(x.date, "", x.endDate, ""),
    fold("SUMMARY:" + esc(holidayName(x.key, lang) + (x.who ? " (" + x.who + ")" : ""))), "TRANSP:TRANSPARENT", "END:VEVENT"].join("\r\n"));

  // Návyky s pevnými dny, jen když si je člověk zapnul: svoje (i soukromé), dětí a ty, které mu ostatní ukazují
  const habits: string[] = [];
  if (habitsOn && acc.full && await habitsPaid(db, { id: profile.id, email: profile.email })) {
    const { data, error } = await db.from("habits").select("*").eq(scope.col, scope.val).order("created_at").limit(200);
    if (error) console.error("calendar habits failed", error.message);
    for (const h of (data || []) as Habit[]) {
      if ((h.is_private && h.user_id !== profile.id) || !name.has(h.child_id)) continue;
      const when = habitWhen(h, today, tz, (d) => schoolOff(d, districtOf(h.child_id)));
      if (when) habits.push(["BEGIN:VEVENT", "UID:habit-" + h.id + "@aloiz", "DTSTAMP:" + stamp, ...when,
        fold("SUMMARY:" + esc(TASK_MARK + name.get(h.child_id) + ": " + h.name)), "TRANSP:TRANSPARENT", "END:VEVENT"].join("\r\n"));
    }
  }

  // Druhy, které jde vypnout (lib/feed.js); nemoc se posílá, jen když si ji člověk zapne
  const events = ((items || []) as Row[]).filter((it) => !(it.type !== "udalost" && it.done))
    .filter((it) => { const k = feedKind(it, allDictTexts); return !k || on[k]; })
    .filter((it) => part === "all" || (part === "events") === (it.type === "udalost")).map((it) => {
    const kid = [it.child_id, ...(it.also_ids || [])].filter((x, k, a) => !!x && a.indexOf(x) === k).map((id) => name.get(id as string)).filter(Boolean).join(", ");
    const prefix = it.type === "udalost" ? "" : TASK_MARK; // dřívější „donest“ je teď úkol
    const lines = ["BEGIN:VEVENT", "UID:" + it.id + "@aloiz", "DTSTAMP:" + stamp];
    // Vícedenní akce (škola v přírodě) jako jeden rozsah od–do, úkoly jen v den termínu
    const ev = it.type === "udalost";
    lines.push(...icsWhen(it.due_date, it.due_time, ev ? it.end_date || "" : "", ev ? it.end_time || "" : "", tz));
    if (isRepeat(it.repeat_rule)) {
      lines.push("RRULE:" + rrule(it.repeat_rule, it.due_date) + (it.repeat_until ? ";UNTIL=" + (it.due_time ? untilUtc(it.repeat_until, tz) : compact(it.repeat_until)) : ""));
      for (const s of it.skip_dates || []) {
        lines.push(it.due_time ? "EXDATE;TZID=" + tz + ":" + compact(s) + "T" + it.due_time.replace(":", "") + "00" : "EXDATE;VALUE=DATE:" + compact(s));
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
    fold("X-WR-CALNAME:" + esc(part === "all" ? "Aloiz" : "Aloiz · " + (CAL_NAME[lang] || CAL_NAME.en)[part])), "X-WR-TIMEZONE:" + tz, "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H",
    ...tzBlock(tz), ...events, ...habits, ...holidays, "END:VCALENDAR"].join("\r\n") + "\r\n";

  return new Response(body, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store", "Content-Disposition": 'inline; filename="aloiz' + (part === "all" ? "" : "-" + part) + '.ics"' },
  });
}
