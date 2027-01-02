import test from "node:test";
import assert from "node:assert/strict";
import { carReminders, readTaskLink, reminderAgain, taskLink, tireState } from "../lib/car.js";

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
