import test from "node:test";
import assert from "node:assert/strict";
import { findFree, freeDefaults, slotHolidays } from "../lib/free.js";
import { holidaysBetween } from "../lib/holidays.js";

const state = d => holidaysBetween(d, d, "none").some(x => x.kind === "state");
const kid = { id: "k", off: d => holidaysBetween(d, d, "Jihlava").length > 0 };
const ctx = (o = {}) => ({ busy: [], today: "2027-01-04", now: "10:00", stateOff: state, adults: true, kids: [kid], ...o });
const ev = (date, o = {}) => ({ ids: null, date, endDate: "", time: "", endTime: "", title: "x", key: date + (o.time || "") + (o.title || ""), ...o });
const q = o => ({ ...freeDefaults("2027-01-04"), to: "2027-12-20", ...o });
const has = (l, a, b) => l.find(s => s.date === a && s.endDate === b);

test("prodloužené víkendy 2027 podle svátků", () => {
  const { free } = findFree(q({}), ctx());
  assert.deepEqual(free.slice(0, 2).map(s => [s.date, s.endDate, s.vac]), [["2027-03-26", "2027-03-29", 0], ["2027-07-03", "2027-07-06", 0]]);
  assert.equal(has(free, "2027-09-25", "2027-09-28").vac, 1);
  assert.equal(has(free, "2027-10-28", "2027-10-31").vac, 1);
  assert.deepEqual(findFree(q({ vac: 0 }), ctx()).free.map(s => s.date), ["2027-03-26", "2027-07-03"]);
});
test("zameškaná škola", () => {
  // Velikonoce: škola je jen do středy, v pátek a pondělí svátek
  assert.equal(findFree(q({ vac: 0 }), ctx()).free[0].school, 0);
  assert.equal(has(findFree(q({}), ctx()).free, "2027-09-25", "2027-09-28").school, 1);
});
test("skoro volno: jedna akce s časem ano, celodenní taky, tři věci ne", () => {
  const w = (busy) => findFree(q({ kind: "weekend", to: "2027-01-10" }), ctx({ busy }));
  assert.equal(w([]).free.length, 1);
  assert.equal(w([ev("2027-01-09", { time: "10:00" })]).near[0].hits.length, 1);
  assert.equal(w([ev("2027-01-09")]).near.length, 1);
  assert.equal(w([ev("2027-01-09"), ev("2027-01-10", { time: "10:00" })]).near.length, 0);
  assert.equal(w([ev("2027-01-07", { endDate: "2027-01-09" })]).free.length, 0);
});
test("hodiny: první volné místo, škola, konec akce, dnešek od teď", () => {
  const h = (busy, o = {}, c = {}) => findFree(q({ kind: "hours", hours: 2, part: "any", to: "2027-01-05", ...o }), ctx({ busy, kids: [], ...c }));
  assert.deepEqual(h([]).free.map(s => s.time), ["10:00", "08:00"]);
  assert.equal(h([ev("2027-01-05", { time: "08:30", endTime: "09:10" })]).free[1].time, "09:15");
  assert.equal(h([], { from: "2027-01-05" }, { kids: [{ ...kid, school: () => ["08:00", "12:35"] }] }).free[0].time, "12:45");
  const n = h([ev("2027-01-05", { time: "18:00", endTime: "20:30" })], { from: "2027-01-05", part: "eve", hours: 3 });
  assert.equal(n.free.length, 0); assert.equal(n.near[0].hits.length, 1);
});
test("několik dní za sebou se nepřekrývá a začíná nejlevnějším", () => {
  const { free } = findFree(q({ kind: "days", days: 9, vac: null, to: "2027-04-30" }), ctx());
  assert.deepEqual([free[0].date, free[0].vac], ["2027-03-20", 4]); // týden před Velikonocemi, pátek svátek
  free.forEach((a, i) => free.forEach((b, j) => { if (i !== j) assert.ok(a.endDate < b.date || b.endDate < a.date); }));
});
test("jen děti: limit platí pro školu", () => {
  const r = findFree(q({ vac: 0, to: "2027-02-10" }), ctx({ adults: false }));
  assert.ok(r.free.every(s => s.school === 0)); assert.ok(r.free.some(s => s.date === "2027-01-29"));
});
test("minulost a obrácené datum", () => {
  assert.deepEqual(findFree(q({ from: "2027-05-01", to: "2027-04-01" }), ctx()), { free: [], near: [] });
});
test("prázdniny a svátky u termínu", () => {
  const h = (date, endDate = "") => slotHolidays({ date, endDate }, holidaysBetween("2026-12-01", "2027-12-31", "Jihlava")).map(x => [x.key, x.inside]);
  // Velikonoce: prázdniny ve čtvrtek na volno pá–po navazují; u samotného víkendu taky
  assert.deepEqual(h("2027-03-26", "2027-03-29"), [["easter", false], ["goodfriday", true], ["eastermonday", true]]);
  assert.deepEqual(h("2027-03-27", "2027-03-28"), [["easter", false], ["goodfriday", false], ["eastermonday", false]]);
  assert.deepEqual(h("2027-02-05", "2027-02-07"), [["spring", true]]);
  assert.deepEqual(h("2027-01-29", "2027-01-31"), [["halfyear", true], ["spring", false]]);
  assert.deepEqual(h("2027-03-26"), [["goodfriday", true]]);
  assert.deepEqual(h("2027-04-16", "2027-04-18"), []);
});
