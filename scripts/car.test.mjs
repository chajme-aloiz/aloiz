import test from "node:test";
import assert from "node:assert/strict";
import { carReminders, readTaskLink, reminderAgain, taskLink, taskUpdate, tireState } from "../lib/car.js";

test("pneumatiky bez údajů nemají stav, rok koupě nahradí rok výroby", () => {
  assert.equal(tireState({size: "205/55 R16", dot: null, depth: null, bought: ""}, "summer", "2026-12-31"), "");
  assert.equal(tireState({dot: 2025}, "summer", "2026-12-31"), "ok");
  assert.equal(tireState({depth: 2}, "summer", "2026-12-31"), "bad");
  assert.equal(tireState({bought: "2026-10-01"}, "winter", "2026-12-31"), "ok");
  assert.equal(tireState({bought: "2015-10-01"}, "winter", "2026-12-31"), "bad");
});
test("nové auto si o tachometr řekne až po týdnu", () => {
  const car = {id: "c", created_at: "2026-12-31T20:00:00Z"};
  assert.equal(carReminders(car, [], "2026-12-31").km, null);
  assert.equal(carReminders(car, [], "2027-01-07").km.date, "2027-01-07");
  assert.equal(carReminders(car, [{car_id: "c", kind: "km", day: "2026-12-31", km: 5}], "2026-12-31").km.date, "2027-01-30");
});

const again = (key, car, logs, link, done, today) => reminderAgain(key, carReminders(car, logs, today)[key], readTaskLink(link), done, today);
test("odškrtnutý tachometr bez km se vrátí až za týden", () => {
  const car = {id: "c", created_at: "2026-12-01T10:00:00Z"};
  const link = taskLink("x", carReminders(car, [], "2027-01-01").km);
  for (const d of ["2026-12-31", "2027-01-01", "2027-01-02", "2027-01-07"]) assert.equal(again("km", car, [], link, "2027-01-01", d), false, d);
  assert.equal(again("km", car, [], link, "2027-01-01", "2027-01-08"), true);
  // Starší odkaz bez cycle
  assert.equal(again("km", car, [], "x|2027-01-01", "2027-01-01", "2027-01-02"), false);
  assert.equal(again("km", car, [], "x|2027-01-01", "2027-01-01", "2027-01-08"), true);
  // Zapsané km: nová připomínka s termínem za 30 dní hned
  assert.equal(again("km", car, [{car_id: "c", kind: "km", day: "2027-01-02", km: 5}], link, "2027-01-01", "2027-01-02"), true);
});
test("odškrtnutá STK, pojištění, známka, olej a přezutí se vrátí až s novým termínem", () => {
  const car = {id: "c", created_at: "2026-01-01", stk_until: "2027-01-20", ins_until: "2027-01-20", vig_until: "2027-01-10", oil_km: 0, mounted: "summer", mounted_day: "2026-06-01"};
  const logs = [{car_id: "c", kind: "servis", oil: true, day: "2025-12-01"}], was = carReminders(car, logs, "2027-01-02");
  for (const k of ["stk", "ins", "vig", "oil", "swap"]){
    assert.equal(again(k, car, logs, taskLink("x", was[k]), "2027-01-02", "2027-01-09"), false, k);
    assert.equal(again(k, car, logs, "x|2027-01-02", "2027-01-02", "2027-01-03"), false, k + " starší odkaz");
  }
  const next = {...car, stk_until: "2029-01-20", ins_until: "2028-01-20", vig_until: "2028-01-10"}, oil = [...logs, {car_id: "c", kind: "servis", oil: true, day: "2027-01-05"}];
  for (const k of ["stk", "ins", "vig", "oil"]) assert.equal(again(k, next, oil, taskLink("x", was[k]), "2027-01-02", "2027-01-06"), true, k);
  assert.equal(again("swap", car, logs, taskLink("x", was.swap), "2027-01-02", "2027-10-16"), true);
});

test("propadlé ručení a dálniční známka se připomínají dál, jako STK", () => {
  const car = {id: "c", stk_until: "2027-01-01", ins_until: "2027-01-01", vig_until: "2027-01-01"};
  for (const k of ["stk", "ins", "vig"]){
    assert.equal(carReminders(car, [], "2027-01-02")[k].date, "2027-01-02", k);
    assert.equal(carReminders(car, [], "2027-04-01")[k], null, k);
  }
});
test("co si člověk u úkolu auta upravil, zůstane do nového termínu", () => {
  const want = {date: "2027-01-05", cycle: "2027-02-01"}, link = readTaskLink("x|2027-01-04|2027-02-01"), title = "Zaplatit ručení (Fabia) do 1. 2. 2027";
  const up = (task, w = want, n = "") => taskUpdate({id: "x", date: "2027-01-04", title, note: "", ...task}, w, link, title, n);
  assert.deepEqual(up({}), {date: "2027-01-05"});
  assert.equal(up({date: "2027-01-20"}), null);
  assert.equal(up({date: "2027-01-05", note: "volat Petrovi", title: "Ručení, volat Petrovi"}), null);
  assert.deepEqual(up({date: "2027-01-05", note: "nejpozději při 12 000 km"}, want, "nejpozději při 15 000 km"), {note: "nejpozději při 15 000 km"});
  assert.deepEqual(up({date: "2027-01-20", note: "volat Petrovi"}, {date: "2028-01-02", cycle: "2028-02-01"}), {date: "2028-01-02"});
});
