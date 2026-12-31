import test from "node:test";
import assert from "node:assert/strict";
import { safeTz, sameClock, todayIn, tzBlock, tzChange, untilUtc } from "../lib/tz.js";
import { icsWhen } from "../lib/span.js";
const D = 864e5, now = Date.parse("2027-01-10T12:00:00Z"), P = "Europe/Prague", B = "America/Sao_Paulo";

test("dnešek a platnost pásma", () => {
  const t = new Date("2026-12-31T23:30:00Z");
  assert.equal(todayIn(P, t), "2027-01-01"); assert.equal(todayIn(B, t), "2026-12-31"); assert.equal(todayIn("Asia/Ho_Chi_Minh", t), "2027-01-01");
  for (const x of ["", null, "Etc/Unknown", "X\r\nEVIL:1", "+05:00", "Nic/Nikde"]) assert.equal(safeTz(x), P);
  assert.ok(sameClock(P, "Europe/Berlin", now)); assert.ok(!sameClock(P, "Europe/London", now)); assert.ok(!sameClock(P, "Africa/Lagos", now));
});
test("změna pásma: hned v cizině, dovolená ne, návrat hned", () => {
  assert.equal(tzChange({saved:P, device:B, lang:"pt", seen:null, now}).save, B);
  assert.equal(tzChange({saved:P, device:"Europe/Bratislava", lang:"sk", seen:null, now}).save, "");
  let r = tzChange({saved:P, device:"Africa/Cairo", lang:"cs", seen:null, now}); assert.equal(r.save, "");
  assert.equal(tzChange({saved:P, device:"Africa/Cairo", lang:"cs", seen:r.seen, now:now + 13 * D}).save, "");
  r = tzChange({saved:P, device:"Africa/Cairo", lang:"cs", seen:r.seen, now:now + 14 * D}); assert.equal(r.save, "Africa/Cairo");
  const stay = tzChange({saved:"Africa/Cairo", device:"Africa/Cairo", lang:"cs", seen:r.seen, now:now + 15 * D});
  assert.equal(tzChange({saved:"Africa/Cairo", device:P, lang:"cs", seen:stay.seen, now:now + 20 * D}).save, P);
  const moved = tzChange({saved:"Africa/Cairo", device:"Africa/Cairo", lang:"cs", seen:r.seen, now:now + 100 * D});
  assert.equal(tzChange({saved:"Africa/Cairo", device:P, lang:"cs", seen:moved.seen, now:now + 101 * D}).save, "");
  const de = tzChange({saved:P, device:"Europe/Berlin", lang:"de", seen:null, now});
  assert.equal(tzChange({saved:P, device:"Europe/Istanbul", lang:"de", seen:de.seen, now}).save, "");
});
test("soubor kalendáře", () => {
  assert.deepEqual(icsWhen("2027-01-10", "08:00", "", "09:00", B), ["DTSTART;TZID=" + B + ":20270110T080000", "DTEND;TZID=" + B + ":20270110T090000"]);
  assert.ok(icsWhen("2027-01-10", "08:00", "", "")[0].includes("TZID=" + P));
  assert.equal(untilUtc("2027-01-10", P), "20270110T225959Z"); assert.equal(untilUtc("2027-07-10", P), "20270710T215959Z"); assert.equal(untilUtc("2027-01-10", B), "20270111T025959Z");
  assert.ok(tzBlock(P, now).includes("RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU"));
  assert.deepEqual(tzBlock(B, now), ["BEGIN:VTIMEZONE", "TZID:" + B, "BEGIN:STANDARD", "TZOFFSETFROM:-0300", "TZOFFSETTO:-0300", "DTSTART:19700101T000000", "END:STANDARD", "END:VTIMEZONE"]);
  const l = tzBlock("Europe/London", now).join("|");
  assert.ok(l.includes("BEGIN:DAYLIGHT|TZOFFSETFROM:+0000|TZOFFSETTO:+0100|DTSTART:20270328T010000")); assert.ok(l.includes("BEGIN:STANDARD|TZOFFSETFROM:+0100|TZOFFSETTO:+0000|DTSTART:20271031T020000"));
  assert.ok(tzBlock("Asia/Kolkata", now).includes("TZOFFSETTO:+0530"));
});
