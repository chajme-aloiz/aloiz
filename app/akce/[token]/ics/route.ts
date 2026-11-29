// GET /akce/<kód>/ics: sdílená akce jako soubor do kalendáře (iPhone, Outlook, Android).
import { loadSharedEvent } from "@/lib/shared-event";

export const dynamic = "force-dynamic";

const esc = (s: string) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const compact = (d: string) => d.replace(/-/g, "");
const pad = (n: number) => String(n).padStart(2, "0");
function nextDay(d: string) { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); }
function plusHour(t: string) { const [h, m] = t.split(":").map(Number); return pad(Math.min(h + 1, 23)) + pad(m); }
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

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ev = await loadSharedEvent(token);
  if (!ev || !ev.date) return new Response("not found", { status: 404 });
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Aloiz//CS", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    ...(ev.time ? TZ_BLOCK : []),
    "BEGIN:VEVENT", "UID:share-" + ev.id + "@aloiz", "DTSTAMP:" + stamp];
  if (ev.time) {
    lines.push("DTSTART;TZID=Europe/Prague:" + compact(ev.date) + "T" + ev.time.replace(":", "") + "00");
    lines.push("DTEND;TZID=Europe/Prague:" + compact(ev.date) + "T" + plusHour(ev.time) + "00");
  } else lines.push("DTSTART;VALUE=DATE:" + compact(ev.date), "DTEND;VALUE=DATE:" + compact(nextDay(ev.date)));
  if (ev.weekly) lines.push("RRULE:FREQ=WEEKLY" + (ev.until ? ";UNTIL=" + compact(ev.until) + (ev.time ? "T225959Z" : "") : ""));
  lines.push("SUMMARY:" + esc(ev.title));
  if (ev.place) lines.push("LOCATION:" + esc(ev.place));
  const desc = [ev.note, ...ev.tasks.map((t) => "• " + t)].filter(Boolean).join("\n");
  if (desc) lines.push("DESCRIPTION:" + esc(desc));
  lines.push("END:VEVENT", "END:VCALENDAR");
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="aloiz-akce.ics"', "Cache-Control": "no-store" },
  });
}
