// GET /akce/<kód>/ics: sdílená akce jako soubor do kalendáře (iPhone, Outlook, Android).
import { loadSharedEvent } from "@/lib/shared-event";
import { icsWhen } from "@/lib/span.js";
import { tzBlock, untilUtc } from "@/lib/tz.js";

export const dynamic = "force-dynamic";

const esc = (s: string) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const compact = (d: string) => d.replace(/-/g, "");
function fold(line: string) {
  const out: string[] = []; let cur = "";
  for (const ch of line) { if (Buffer.byteLength(cur + ch) > 73) { out.push(cur); cur = " " + ch; } else cur += ch; }
  out.push(cur); return out.join("\r\n");
}

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ev = await loadSharedEvent(token);
  if (!ev || !ev.date) return new Response("not found", { status: 404 });
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Aloiz//CS", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    ...(ev.time ? tzBlock(ev.tz) : []),
    "BEGIN:VEVENT", "UID:share-" + ev.id + "@aloiz", "DTSTAMP:" + stamp];
  lines.push(...icsWhen(ev.date, ev.time, ev.endDate, ev.endTime, ev.tz));
  if (ev.weekly) lines.push("RRULE:" + ev.rrule + (ev.until ? ";UNTIL=" + (ev.time ? untilUtc(ev.until, ev.tz) : compact(ev.until)) : ""));
  lines.push("SUMMARY:" + esc(ev.title));
  if (ev.place) lines.push("LOCATION:" + esc(ev.place));
  const desc = [ev.note, ...ev.tasks.map((t) => "• " + t)].filter(Boolean).join("\n");
  if (desc) lines.push("DESCRIPTION:" + esc(desc));
  lines.push("END:VEVENT", "END:VCALENDAR");
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="aloiz-akce.ics"', "Cache-Control": "no-store" },
  });
}
