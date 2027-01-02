import { test } from "node:test";
import assert from "node:assert/strict";
import * as H from "../lib/habits.js";

const base = { id: "h1", kind: "done", target: 1, freq: "day", days: [], times: 1, start_day: "2027-01-01", end_day: null, reward: 0, paid: [] };
const recs = (o) => new Map(Object.entries(o).map(([d, n]) => ["2027-01-" + d, n === "s" ? { n: 0, skip: true } : { n }]));
const T = "2027-01-10"; // neděle
const ctx = (sick = [], off = []) => ({ sick: (d) => sick.includes(d), off: (d) => off.includes(d) });

test("každý den: vynechaný den kazí řadu, dnešek se počítá až po splnění", () => {
  const r = recs({ "01": 1, "02": 1, "03": 0, "04": 1, "05": 1, "06": 1, "07": 1, "08": 1, "09": 1 });
  assert.deepEqual(H.stats(base, r, T), { pct: 88, done: 8, total: 9, streak: 6, best: 6, skipped: 0, unit: "day" });
  assert.equal(H.dayState(base, r, "2027-01-03", T), "miss");
  assert.equal(H.dayState(base, r, T, T), "open");
  r.set(T, { n: 1 });
  assert.equal(H.stats(base, r, T).streak, 7);
});
test("nemoc a vynechaný den se nepočítají a řadu nepřeruší", () => {
  const r = recs({ "01": 1, "02": 1, "03": "s", "06": 1, "07": 1, "08": 1, "09": 1 }), c = ctx(["2027-01-04", "2027-01-05"]);
  const s = H.stats(base, r, T, c);
  assert.deepEqual([s.pct, s.streak, s.total, s.skipped], [100, 6, 6, 3]);
  r.set("2027-01-04", { n: 1 }); // splnil i v nemoci
  assert.equal(H.stats(base, r, T, c).streak, 7);
});
test("vybrané a školní dny", () => {
  const h = { ...base, freq: "days", days: [1, 3] };
  assert.equal(H.dayState(h, new Map(), "2027-01-05", T), "off");
  assert.equal(H.dayState(h, new Map(), "2027-01-04", T), "miss");
  const s = { ...base, freq: "school" };
  assert.equal(H.scheduled(s, "2027-01-09"), false);
  assert.equal(H.dayState(s, new Map(), "2027-01-04", T, ctx([], ["2027-01-04"])), "off");
  // Splněno navíc mimo rozvrh výsledek nemění
  assert.equal(H.stats(h, recs({ "04": 1, "05": 1, "06": 1 }), T).total, 2);
});
test("množství", () => {
  const h = { ...base, kind: "count", target: 8 };
  assert.equal(H.dayState(h, recs({ "09": 7 }), "2027-01-09", T), "miss");
  assert.equal(H.dayState(h, recs({ "09": 8 }), "2027-01-09", T), "done");
  assert.deepEqual(H.tapped(h, { n: 3 }), { n: 4, skip: false });
});
test("třikrát týdně: po týdnech, v kratším prvním týdnu platí zvolený cíl", () => {
  const full = { ...base, freq: "week", times: 3, start_day: "2027-01-01" }, h = { ...full, days: [1] };
  // 1.–3. 1. (pá–ne): bez volby celý cíl, nejvýš ale tolik, kolik zbývá dnů
  assert.deepEqual(H.firstPeriod(full), { to: "2027-01-03", max: 3 });
  assert.equal(H.firstPeriod({ ...full, start_day: "2027-01-04" }), null);
  assert.equal(H.periodState(full, recs({ "02": 1 }), "2027-01-02", T).need, 3);
  assert.equal(H.periodState({ ...full, start_day: "2027-01-02" }, recs({}), "2027-01-02", T).need, 2);
  assert.equal(H.periodState({ ...full, end_day: "2027-01-05" }, recs({}), "2027-01-04", T).need, 2);
  assert.equal(H.periodState(h, recs({}), "2027-01-05", T).need, 3);
  assert.equal(H.periodState(h, recs({ "02": 1 }), "2027-01-02", T).need, 1);
  const r = recs({ "02": 1, "04": 1, "06": 1 });
  assert.equal(H.periodState(h, r, T, T).state, "open");
  assert.equal(H.waiting(h, r, T), true);
  assert.equal(H.stats(h, r, T).streak, 1);
  r.set("2027-01-08", { n: 1 });
  assert.equal(H.waiting(h, r, T), false);
  assert.deepEqual([H.stats(h, r, T).streak, H.stats(h, r, T).pct, H.stats(h, r, T).unit], [2, 100, "week"]);
  assert.equal(H.stats(h, recs({ "02": 1, "04": 1, "06": 1 }), "2027-01-11").pct, 75);
  assert.equal(H.dayState(h, r, "2027-01-05", T), "off");
});
test("omezit: nezapsané je dodržené, překročení kazí", () => {
  const day = { ...base, kind: "limit", target: 1 };
  assert.deepEqual([H.stats(day, recs({ "02": 1, "03": 2 }), T).pct, H.stats(day, recs({ "02": 1, "03": 2 }), T).streak], [88, 6]);
  const week = { ...day, freq: "week" };
  const r = recs({ "05": 1, "07": 1 });
  assert.equal(H.dayState(week, r, "2027-01-05", T), "done");
  assert.equal(H.dayState(week, r, "2027-01-07", T), "miss");
  assert.equal(H.periodState(week, r, T, T).state, "miss");
  assert.equal(H.periodState(week, recs({ "05": 1 }), T, T).state, "open");
  assert.equal(H.waiting(week, r, T), false);
  const zero = { ...base, kind: "limit", target: 0 };
  assert.equal(H.dayState(zero, recs({ "05": 1 }), "2027-01-05", T), "miss");
});
test("konec návyku a roční přehled", () => {
  const h = { ...base, end_day: "2027-01-05" }, r = recs({ "01": 1, "02": 1, "03": 1, "04": 1, "05": 1 });
  assert.equal(H.ended(h, T), true);
  assert.deepEqual([H.stats(h, r, T).pct, H.stats(h, r, T).total], [100, 5]);
  assert.equal(H.waiting(h, r, T), false);
  assert.deepEqual(H.yearMonths(h, r, "2027", T).slice(0, 2), [100, null]);
});
test("dnešní návyky", () => {
  assert.equal(H.isToday(base, recs({ 10: 1 }), T), true);
  assert.equal(H.isToday({ ...base, freq: "days", days: [1] }, new Map(), T), false);
  assert.equal(H.isToday({ ...base, kind: "limit" }, new Map(), T), false);
});
test("odměna za celý týden, podruhé ne, po opravě se ruší", () => {
  const h = { ...base, reward: 20, start_day: "2027-01-04" }, r = recs({ "04": 1, "05": 1, "06": 1, "07": 1, "08": 1, "09": 1 });
  assert.deepEqual(H.rewards(h, r, T), { add: [], drop: [] });
  r.set(T, { n: 1 });
  assert.deepEqual(H.rewards(h, r, T), { add: ["2027-01-04"], drop: [] });
  const paid = { ...h, paid: ["2027-01-04"] };
  assert.deepEqual(H.rewards(paid, r, T), { add: [], drop: [] });
  r.set("2027-01-06", { n: 0 });
  assert.deepEqual(H.rewards(paid, r, T), { add: [], drop: ["2027-01-04"] });
  assert.deepEqual(H.rewards({ ...h, reward: 0 }, r, T), { add: [], drop: [] });
  // Omezení: až po skončení týdne, starší týdny než reward_from ne
  const l = { ...h, kind: "limit", freq: "week", target: 1, reward_from: "2027-01-04" };
  assert.deepEqual(H.rewards(l, recs({ "05": 1 }), T).add, []);
  assert.deepEqual(H.rewards(l, recs({ "05": 1 }), "2027-01-11").add, ["2027-01-04"]);
});

test("nový návyk z vlastní věty", () => {
  const about = { today: "2027-01-02", self: "ja", kids: [{ id: "ja", adult: true }, { id: "ema", adult: false }] };
  const raw = { name: "Navštívit Brno", kid: "", kind: "done", target: 1, unit: "", freq: "month", days: [], times: 1, start: "", end: "2027-12-31", remind: "" };
  const one = (x) => H.readNewHabits([{ ...raw, ...x }], about)[0];
  assert.deepEqual(one({}), { child_id: "ja", name: "Navštívit Brno", kind: "done", freq: "month", target: 1, unit: "", days: [], times: 1, start_day: "2027-01-02", end_day: "2027-12-31", remind: "", is_private: true });
  // Návyk dítěte vidí oba rodiče; cizí nebo neznámý člen = já
  assert.equal(one({ kid: "ema" }).is_private, false);
  assert.equal(one({ kid: "x" }).child_id, "ja");
  assert.equal(one({ name: " " }), undefined);
  // Množství jen s číslem, omezení na nulu je Nedělat a smí se večer zeptat
  const water = one({ kind: "count", target: 8, unit: "sklenic", freq: "day", remind: "18:30" });
  assert.deepEqual([water.kind, water.target, water.unit, water.remind, water.times], ["count", 8, "sklenic", "18:30", 1]);
  assert.equal(one({ kind: "count", target: 0 }).kind, "done");
  const smoke = one({ kind: "limit", target: 0, freq: "days", days: [1], remind: "08:00" });
  assert.deepEqual([smoke.kind, smoke.target, smoke.freq, smoke.days, smoke.remind], ["limit", 0, "day", [], "08:00"]);
  // Dny: bez výběru nebo všech sedm = každý den; školní dny jen u dítěte; sedmkrát týdně = denně
  assert.deepEqual(one({ freq: "days", days: [5, 1, 5, 9] }).days, [1, 5]);
  assert.equal(one({ freq: "days", days: [] }).freq, "day");
  assert.equal(one({ freq: "school" }).freq, "day");
  assert.equal(one({ freq: "school", kid: "ema" }).freq, "school");
  assert.equal(one({ freq: "week", times: 7 }).freq, "day");
  assert.equal(one({ freq: "week", times: 3 }).times, 3);
  // Začátek v minulosti = dnes, nesmyslný konec se zahodí
  assert.equal(one({ start: "2026-12-01" }).start_day, "2027-01-02");
  assert.equal(one({ start: "2027-02-01" }).start_day, "2027-02-01");
  assert.equal(one({ end: "2026-12-31" }).end_day, null);
  assert.equal(one({ end: "2027-02-31" }).end_day, null);
  assert.deepEqual(H.readNewHabits(undefined, about), []);
});

test("nedělat: zapisuje se jen porušení", () => {
  const h = { ...base, kind: "limit", target: 0, freq: "day", end_day: "2027-01-10" };
  assert.ok(H.isAvoid(h) && !H.isAvoid({ ...h, freq: "week" }) && !H.isAvoid({ ...h, target: 1 }));
  // Bez zápisu vychází každý den, dnešek se počítá až po půlnoci
  assert.equal(H.stats(h, new Map(), T).streak, 9);
  const r = recs({ "04": 1 });
  assert.deepEqual(H.stats(h, r, T), { pct: 88, done: 8, total: 9, streak: 5, best: 5, skipped: 0, unit: "day" });
  assert.deepEqual([H.stats(h, r, "2027-01-15").done, H.stats(h, r, "2027-01-15").total], [9, 10]);
  // Porušeno jde vrátit, večer se ptá, jen dokud není dnešek porušený
  assert.deepEqual([H.tapped(h, undefined).n, H.tapped(h, { n: 1 }).n], [1, 0]);
  assert.ok(H.holds(h, r, T) && !H.holds(h, recs({ 10: 1 }), T) && !H.holds(h, r, "2027-01-15") && !H.isToday(h, r, T));
  const made = H.readNewHabits([{ name: "Nekupovat sladké", kind: "limit", target: 0, freq: "week", times: 1, end: "2027-02-01", remind: "20:00" }], { today: "2027-01-02", self: "ja", kids: [{ id: "ja", adult: true }] })[0];
  assert.deepEqual([H.isAvoid(made), made.remind, made.end_day], [true, "20:00", "2027-02-01"]);
});
