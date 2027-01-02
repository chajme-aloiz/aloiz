import test from "node:test";
import assert from "node:assert/strict";
import { fuelQty, fuelStats, isFuelDoc } from "../lib/fuel.js";

const T = (day, km, liters, price, info = {}, more = {}) => ({car_id: "c", kind: "tank", day, km, price, currency: "CZK", info: {liters, ...info}, ...more});
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.001, a + " ≠ " + b);

test("spotřeba mezi dvěma plnými nádržemi", () => {
  const s = fuelStats([T("2027-01-20", 10600, 36, 1440), T("2027-01-01", 10000, 50, 1900)], "c");
  near(s.units.l.avg, 6); near(s.units.l.last, 6); near(s.units.l.perKm, 2.4); near(s.units.l.price, 40);
  assert.equal(s.fills[0].per, 0);
});
test("jedno tankování spotřebu nemá", () => assert.equal(fuelStats([T("2027-01-01", 10000, 50, 1900)], "c").units.l.avg, 0));
test("neúplné tankování se přičte k dalšímu plnému", () => {
  const s = fuelStats([T("2027-01-01", 10000, 50, 1900), T("2027-01-05", 10300, 10, 400, {full: false}), T("2027-01-09", 10500, 20, 800)], "c");
  near(s.units.l.avg, 6); assert.deepEqual(s.fills.map(f => f.per > 0), [false, false, true]);
});
test("chybějící množství úsek vynechá, další plná nádrž začíná znovu", () => {
  const s = fuelStats([T("2027-01-01", 10000, 50, 1900), T("2027-01-05", 10300, null, 900), T("2027-01-09", 10800, 35, 1400)], "c");
  near(s.units.l.avg, 7); assert.equal(s.units.l.points.length, 1); near(s.units.l.perKm, 2300 / 800);
});
test("plná nádrž bez km se přičte k další", () => near(fuelStats([T("2027-01-01", 10000, 50, 1), T("2027-01-05", null, 30, 1), T("2027-01-09", 11000, 30, 1)], "c").units.l.avg, 6));
test("km z tachometru zapsaného týž den", () =>
  near(fuelStats([T("2027-01-01", 10000, 50, 1), T("2027-01-09", null, 30, 1), {car_id: "c", kind: "km", day: "2027-01-09", km: 10500}], "c").units.l.avg, 6));
test("překlep v km (méně než minule) nedá zápornou spotřebu", () => assert.equal(fuelStats([T("2027-01-01", 10000, 50, 1), T("2027-01-09", 1050, 30, 1)], "c").units.l.avg, 0));
test("benzin a elektřina zvlášť, jiné auto se nepočítá", () => {
  const s = fuelStats([T("2027-01-01", 1000, 20, 800), T("2027-01-02", 1000, 10, 50, {unit: "kWh"}), T("2027-01-09", 1200, 18, 90, {unit: "kWh"}), T("2027-01-10", 1500, 10, 400), {...T("2027-01-08", 1100, 99, 1), car_id: "x"}], "c");
  near(s.units.l.avg, 2); near(s.units.kWh.avg, 9);
});
test("účtenka z pumpy", () => {
  assert.ok(isFuelDoc({product: "Natural 95"})); assert.ok(isFuelDoc({lines: [{name: "Motorová nafta 42,15 l"}]}));
  assert.ok(!isFuelDoc({product: "Motorový olej pro diesel 5W-30"})); assert.ok(!isFuelDoc({product: "Stěrače"}));
  assert.deepEqual(fuelQty({lines: [{name: "Natural 95 42,15 l"}]}), {liters: 42.15, unit: "l"}); assert.deepEqual(fuelQty({product: "Nabíjení 18.5 kWh"}), {liters: 18.5, unit: "kWh"});
  assert.deepEqual(fuelQty({product: "Natural 95"}), {});
});
