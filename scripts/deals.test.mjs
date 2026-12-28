import test from "node:test";
import assert from "node:assert/strict";
import { byShop, dealScore, dealsFor } from "../lib/deals.js";

const T = "2026-12-29";
const d = (shop, name, what, price, amount, unit, from = "2026-12-28", to = "2027-01-03") => ({shop, name, what, price, amount, unit, valid_from: from, valid_to: to});
const deals = [
  d("kaufland", "Bohemilk Máslo", ["máslo"], 29.9, 250, "g"),
  d("lidl", "Máslo malé", ["máslo"], 27.9, 200, "g"),
  d("penny", "Arašídové máslo", ["arašídové máslo"], 60, 350, "g"),
  d("lidl", "Vepřová plec", ["vepřová plec", "vepřové maso"], 59.9, 1000, "g", "2027-01-02"),
  d("kaufland", "Vepřová pečeně", ["vepřová pečeně", "vepřové maso"], 82.9, 1000, "g"),
  d("kaufland", "Staré mléko", ["mléko"], 9.9, 1000, "ml", "2026-12-20", "2026-12-28"),
];
const all = ["lidl", "kaufland", "penny"];

test("najde i jiný tvar slova, množství nevadí", () => {
  assert.equal(dealScore("rohlíky 10 ks", {what: ["rohlík"]}), 1);
  assert.equal(dealScore("2 l mléka", {what: ["mléko"]}), 1);
  assert.equal(dealScore("maso", {what: ["máslo"]}), 0);
  assert.equal(dealScore("máslo", {what: ["arašídové máslo"]}), 0);
});
test("řadí podle ceny za kilo, z obchodu jen jedna", () =>
  assert.deepEqual(dealsFor("máslo", deals, all, T).map(x => x.shop), ["kaufland", "lidl"]));
test("přesnější shoda má přednost", () =>
  assert.deepEqual(dealsFor("arašídové máslo", deals, all, T).map(x => x.shop), ["penny"]));
test("jen vybrané obchody a platné akce, nadcházející až na konci", () => {
  assert.deepEqual(dealsFor("máslo", deals, ["lidl"], T).map(x => x.shop), ["lidl"]);
  assert.deepEqual(dealsFor("mléko", deals, all, T), []);
  assert.deepEqual(dealsFor("vepřové maso", deals, all, T).map(x => [x.shop, x.soon]), [["kaufland", false], ["lidl", true]]);
});
test("rozdělení podle obchodů, bez akce na konci", () =>
  assert.deepEqual(byShop(["sůl", "máslo", "vepřové maso"], deals, all, T), [{shop: "kaufland", items: ["máslo", "vepřové maso"]}, {shop: "", items: ["sůl"]}]));
