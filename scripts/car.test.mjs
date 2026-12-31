import test from "node:test";
import assert from "node:assert/strict";
import { carReminders, tireState } from "../lib/car.js";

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
