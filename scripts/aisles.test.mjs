// Oddělení a našeptávač v Nákupu: node --test scripts/aisles.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { aisleOf, byAisle, oftenBought, suggest } from "../lib/aisles.js";

test("oddělení podle názvu, i s množstvím, skloňováním a upřesněním", () => {
  const cs = {"2x mléko": "dairy", "Mléka 6 ks": "dairy", "rohlíky 10": "bakery", "rajčatový protlak": "pantry", "Rajčata": "produce", "mléčná čokoláda": "sweets", "mléko do kávy": "dairy",
    "toaletní papír": "home", "zubní pasta": "home", "mleté maso": "meat", "máslo": "dairy", "pomazánkové máslo": "dairy", "papír na pečení": "home", "granule pro psa": "pet", "mražená pizza": "frozen",
    "čaj": "drinks", "šroubky": "other", "kuřecí prsa": "meat", "tuňák": "pantry", "Eidam 30%": "dairy", "plavky": "other", "sešity": "other", "houby": "produce", "houbičky na nádobí": "home", "sůl": "pantry", "sýr": "dairy", "Kola 2 l": "drinks", "kolo": "other"};
  for (const [n, a] of Object.entries(cs)) assert.equal(aisleOf(n, "cs"), a, n);
  const more = [["toilet paper", "en", "home"], ["orange juice", "en", "drinks"], ["ice cream", "en", "frozen"], ["peanut butter", "en", "pantry"], ["jus d’orange", "fr", "drinks"], ["pommes de terre", "fr", "produce"], ["pan de molde", "es", "bakery"],
    ["Hackfleisch", "de", "meat"], ["papier toaletowy", "pl", "home"], ["masło", "pl", "dairy"], ["sữa chua", "vi", "dairy"], ["sữa tắm", "vi", "home"], ["दूध", "hi", "dairy"], ["الحليب", "ar", "dairy"], ["diş macunu", "tr", "home"], ["susu", "id", "dairy"],
    ["mlieko", "sk", "dairy"], ["sýr", "sk", "dairy"], ["milk", "de", "dairy"], ["carta igienica", "it", "home"], ["pão de queijo", "pt", "frozen"], ["alışveriş", "tr", "other"], ["молока 2 л", "uk", "dairy"], ["М'ясо", "uk", "meat"], ["огірок", "uk", "produce"], ["кава з молоком", "uk", "drinks"], ["туалетний папір", "uk", "home"], ["шоколадне морозиво", "uk", "frozen"], ["зошити", "uk", "other"], ["кисломолочний сир", "uk", "dairy"], ["сирники", "uk", "other"], ["соняшникова олія", "uk", "pantry"]];
  for (const [n, l, a] of more) assert.equal(aisleOf(n, l), a, l + " " + n);
});

test("pořadí oddělení jako v obchodě, neznámé poslední", () => {
  assert.deepEqual(byAisle(["šroubky", "mléko", "jablka", "máslo"], "cs"), [{aisle: "produce", items: ["jablka"]}, {aisle: "dairy", items: ["mléko", "máslo"]}, {aisle: "other", items: ["šroubky"]}]);
});

test("co se kupuje pořád a nápovědy při psaní", () => {
  const b = (n, at) => ({n, at}), often = oftenBought([b("mléko", 1), b("Mléko", 3), b("rohlíky", 2), b("rohlíky", 4), b("rohlíky", 5), b("plavky", 6)]);
  assert.deepEqual(often, ["Rohlíky", "Mléko"]);
  assert.deepEqual(suggest("", {often, skip: ["mléko"]}), ["Rohlíky"]);
  assert.deepEqual(suggest("", {often: []}), []);
  assert.equal(suggest("ml", {often})[0], "Mléko");
  assert.deepEqual(suggest("mléko, roh", {often}), ["Rohlíky"]);
  assert.ok(suggest("tvar", {lang: "cs"}).includes("Tvaroh"));
  assert.deepEqual(suggest("tvaroh", {lang: "cs"}), []);
  assert.equal(suggest("pla", {past: ["plavky"], lang: "cs"})[0], "Plavky");
});
