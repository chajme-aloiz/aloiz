import test from "node:test";
import assert from "node:assert/strict";
import { cleanEnd, isDate, isTime } from "../lib/span.js";
import { lateOnly } from "../lib/repeat.js";

test("nesmyslné datum a čas od AI neprojdou", () => {
  for (const d of ["2027-02-30", "2027-13-01", "2027-00-10", "2027-2-3", "", null, 5]) assert.equal(isDate(d), false, String(d));
  for (const d of ["2027-02-28", "2028-02-29", "2027-12-31"]) assert.equal(isDate(d), true, d);
  for (const x of ["25:99", "24:00", "12:60", "9:00", "", null]) assert.equal(isTime(x), false, String(x));
  for (const x of ["00:00", "23:59", "09:05"]) assert.equal(isTime(x), true, x);
  assert.deepEqual(cleanEnd({date: "2027-02-01", time: "10:00", endDate: "2027-02-30", endTime: "25:00"}), {endDate: "", endTime: ""});
});

test("zmeškaný nájem visí, týdenní úkoly se nehromadí", () => {
  const day = ms => new Date(ms).toISOString().slice(0, 10), made = Date.parse("2026-06-01");
  const occ = (b, ...d) => d.map(date => ({id: b.id, date, _base: {createdAt: made, doneDates: [], ...b}, _occ: date}));
  const run = l => lateOnly(l, day).map(i => i.date);
  assert.deepEqual(run(occ({id: "n", repeat: "monthly", kind: "pay"}, "2026-11-30", "2026-12-31")), ["2026-11-30", "2026-12-31"]);
  assert.deepEqual(run(occ({id: "m", repeat: "monthly"}, "2026-11-30", "2026-12-31")), ["2026-12-31"]);
  assert.deepEqual(run(occ({id: "m", repeat: "monthly", doneDates: ["2026-12-31"]}, "2026-11-30")), []);
  assert.deepEqual(run(occ({id: "w", repeat: "weekly"}, "2026-12-22", "2026-12-29")), []);
  assert.deepEqual(run(occ({id: "new", repeat: "monthly", kind: "pay", createdAt: Date.parse("2026-12-15")}, "2026-11-30", "2026-12-31")), ["2026-12-31"]);
  assert.equal(lateOnly([{id: "x", date: "2026-12-01"}], day).length, 1);
});
