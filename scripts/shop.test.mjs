import test from "node:test";
import assert from "node:assert/strict";
import {shopName,  parseShop, buildShop, isShopList, boughtSet, boughtPay, addToShop, splitItems, shortShop } from "../lib/shop.js";

const items = s => parseShop(s)?.items;
const round = s => { const p = parseShop(s); return buildShop(p, p.items); };

test("nákup se rozdělí na věci a složí zpátky s čárkami", () => {
  assert.deepEqual(items("Koupit Brambory, kola, mlete maso, ovoce"), ["Brambory", "kola", "mlete maso", "ovoce"]);
  assert.equal(round("Koupit mléko,rohlíky ; máslo a vejce"), "Koupit mléko, rohlíky, máslo, vejce");
  assert.equal(round("Nákup na oslavu: chleba, sýr, džus, brčka"), "Nákup na oslavu: chleba, sýr, džus, brčka");
  assert.equal(round("Milch, Brot, Eier, Butter kaufen"), "Milch, Brot, Eier, Butter kaufen");
  assert.equal(round("Buy milk, bread, butter and eggs"), "Buy milk, bread, butter, eggs");
  assert.equal(round("Beli susu, roti, mentega dan telur"), "Beli susu, roti, mentega, telur");
  assert.equal(round("Mua sữa, bánh mì, bơ và trứng"), "Mua sữa, bánh mì, bơ, trứng");
});
test("čárka v čísle a v závorce nedělí", () => {
  assert.deepEqual(items("Koupit 1,5 l mléka, zeleninu (mrkev, celer), sůl"), ["1,5 l mléka", "zeleninu (mrkev, celer)", "sůl"]);
});
test("seznam u nákupu s aspoň dvěma věcmi", () => {
  assert.equal(isShopList({type: "ukol", title: "Koupit a, b, c, d"}), true);
  assert.equal(isShopList({type: "ukol", title: "Koupit Rozmaryn, bazalka"}), true);
  assert.equal(isShopList({type: "ukol", title: "Koupit mléko, chleba, sýr"}), true);
  assert.equal(isShopList({type: "ukol", title: "Koupit 1,5 l mléka"}), false);
  assert.equal(isShopList({type: "ukol", title: "Koupit mléko a chleba"}), false);
  assert.equal(isShopList({type: "ukol", title: "Zabalit plavky, ručník, čepici, brýle"}), false);
  assert.equal(isShopList({type: "udalost", title: "Koupit a, b, c, d"}), false);
  assert.equal(isShopList({type: "ukol", kind: "pay", title: "Koupit a, b, c, d"}), false);
});
test("koupené: bez smazaných věcí a jen pro daný termín", () => {
  const pay = boughtPay(["Mléko", "sýr"], new Set(["mléko", "pryč"]), "2026-12-22");
  assert.deepEqual(pay, {bought: ["mléko"], occ: "2026-12-22"});
  assert.equal(boughtSet({pay}, "2026-12-22").size, 1);
  assert.equal(boughtSet({pay}, "2026-12-29").size, 0);
  assert.equal(boughtSet({pay: {amount: 5}}).size, 0);
});
test("přidání věci, která už v seznamu je, ji vrátí mezi nekoupené", () => {
  const r = addToShop(["mléko", "sýr"], new Set(["mléko"]), splitItems("Mléko, máslo"));
  assert.deepEqual(r.items, ["mléko", "sýr", "máslo"]);
  assert.equal(r.set.size, 0);
});
test("krátký název: první tři věci a tři tečky", () => {
  assert.equal(shortShop({type: "ukol", title: "Koupit Brambory, kola, pifko, dzusy, mliko"}), "Koupit Brambory, kola, pifko…");
  assert.equal(shortShop({type: "ukol", title: "Milch, Brot, Eier, Butter kaufen"}), "Milch, Brot, Eier… kaufen");
  assert.equal(shortShop({type: "ukol", title: "Koupit Rozmaryn, bazalka"}), "Koupit Rozmaryn, bazalka");
  assert.equal(shortShop({type: "udalost", title: "Výlet, hrad, zámek, zoo"}), "Výlet, hrad, zámek, zoo");
});
test("název v Nákupu: dvojtečka za slovesem zmizí", () => {
  assert.equal(shopName("Koupit: mléko"), "Mléko");
  assert.equal(shopName("Koupit si : boty"), "Boty");
  assert.equal(shopName("Nákup - chleba"), "Chleba");
  assert.equal(shopName("Koupit sirup"), "Sirup");
  assert.equal(shopName("Koupit si plavky"), "Plavky");
  assert.equal(shopName("Buy: milk"), "Milk");
  assert.equal(shopName("Beli baju renang"), "Baju renang");
  assert.equal(shopName("Mua đồ bơi"), "Đồ bơi");
});
test("nákup s dvojtečkou (věci v 1. pádu od AI) je seznam i jedna věc", () => {
  assert.deepEqual(items("Koupit: voda, šunka, láhev na pití"), ["voda", "šunka", "láhev na pití"]);
  assert.equal(round("Koupit: voda, šunka"), "Koupit: voda, šunka");
  assert.equal(shopName("Koupit: pláštěnka"), "Pláštěnka");
});
