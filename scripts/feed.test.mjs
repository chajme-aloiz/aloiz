import { test } from "node:test";
import assert from "node:assert/strict";
import { feedKind, feedPrefs, habitWhen } from "../lib/feed.js";

const names = k => ({"rc.title":["Účtenky","Receipts"], "hl.title":["Hlídač termínů"], "car.title":["Auto","Car"]})[k];
const task = o => feedKind({id:"x", type:"ukol", kind:"", source:"Ručně", title:"Zavolat", ...o}, names);
test("druh záznamu podle toho, odkud je", () => {
  assert.equal(task({}), "");
  assert.equal(task({source:"Účtenka"}), "rc");
  assert.equal(task({source:"Receipts"}), "rc");
  assert.equal(task({source:"Předplatné", kind:"pay"}), "sb");
  assert.equal(task({source:"Hlídač termínů"}), "docs");
  assert.equal(task({source:"Car"}), "car");
  assert.equal(task({id:"vypis-u-2027-01"}), "stmt");
  assert.equal(task({kind:"pay"}), "pay");
  assert.equal(task({title:"Koupit mléko"}), "shop");
  assert.equal(task({source:"", title:null}), "");
  assert.equal(feedKind({id:"x", type:"udalost", kind:"bday"}, names), "days");
  assert.equal(feedKind({id:"x", type:"udalost", kind:"sick"}, names), "sick");
  assert.equal(feedKind({id:"x", type:"udalost", kind:"hold", source:"Auto"}, names), "");
});
test("bez volby jde vše kromě nemoci a návyků", () => {
  const d = feedPrefs(null);
  assert.deepEqual(Object.keys(d).filter(k => !d[k]), ["sick", "habits"]);
  const p = feedPrefs({aloiz_feed:{rc:false, habits:true, sick:"ano"}});
  assert.deepEqual([p.rc, p.habits, p.sick, p.sb], [false, true, false, true]);
});
const h = {kind:"done", freq:"day", days:[], start_day:"2027-01-01", end_day:null, remind:""}, T = "2027-01-01", TZ = "Europe/Prague"; // pátek
test("návyk v kalendáři", () => {
  assert.deepEqual(habitWhen(h, T, TZ), ["DTSTART;VALUE=DATE:20270101", "DTEND;VALUE=DATE:20270102", "RRULE:FREQ=DAILY"]);
  assert.deepEqual(habitWhen({...h, freq:"days", days:[3,1], remind:"07:50", end_day:"2027-02-01"}, T, TZ),
    ["DTSTART;TZID=Europe/Prague:20270104T075000", "DTEND;TZID=Europe/Prague:20270104T080500", "RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20270201T225959Z"]);
  const s = habitWhen({...h, freq:"school", end_day:"2027-01-10"}, T, TZ, d => d === "2027-01-01");
  assert.deepEqual(s.slice(2), ["RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;UNTIL=20270110", "EXDATE;VALUE=DATE:20270101"]);
  for (const x of [{freq:"week"}, {freq:"month"}, {kind:"limit"}, {end_day:"2026-12-31"}, {freq:"days", days:[]}]) assert.equal(habitWhen({...h, ...x}, T, TZ), null);
  assert.ok(habitWhen({...h, remind:"23:50"}, T, TZ)[1].endsWith("20270101T235900"));
});
