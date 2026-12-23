import test from "node:test";
import assert from "node:assert/strict";
import { isCarDoc } from "../lib/car.js";

const doc = (product, shop = "", lines = []) => isCarDoc({product, shop, lines: lines.map(name => ({name}))});
test("doklady kolem auta", () => {
  for (const p of ["Stěrače Bosch", "Motorový olej 5W-30", "Natural 95", "Autobaterie Varta", "4× pneumatiky Michelin", "Přezutí na zimní", "Dálniční známka", "Brzdové destičky", "Scheibenwischer", "Motoröl",
    "Engine oil", "Plaquettes de frein", "Aceite de motor", "Tergicristalli", "Fren balatası", "Klocki hamulcowe", "Óleo do motor", "Lastik", "وقود السيارة", "पेट्रोल"]) assert.ok(doc(p), p);
  assert.ok(doc("Nákup", "Orlen Benzina"));
  assert.ok(doc("", "Auto Kelly a.s."));
  assert.ok(doc("Nákup", "Tesco", ["Rohlík", "Směs do ostřikovačů"]));
});
test("ostatní účtenky ne", () => {
  for (const p of ["Automatická pračka Bosch", "Potraviny", "Skříň PAX", "Telefon Motorola", "Kávový servis", "Olivový olej", "Macchina da caffè", "Carte cadeau", "Knihy"]) assert.ok(!doc(p), p);
  assert.ok(!doc("Boty", "Deichmann"));
  assert.ok(!isCarDoc(null));
});
