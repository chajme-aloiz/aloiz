import test from "node:test";
import assert from "node:assert/strict";
import { giftDate, giftDay, giftRemind, giftShown } from "../lib/gift.js";
import { occurrences } from "../lib/repeat.js";

test("termín je den před oslavou", () => {
  assert.equal(giftDay(1, 5), "01-04"); assert.equal(giftDay(1, 1), "12-31");
  assert.equal(giftDay(3, 1), "02-28"); assert.equal(giftDay(2, 29), "02-28");
});
test("nejbližší termín, i přes nový rok", () => {
  assert.equal(giftDate(1, 5, "2026-12-30"), "2027-01-04");
  assert.equal(giftDate(1, 1, "2026-12-30"), "2026-12-31");
  assert.equal(giftDate(12, 30, "2026-12-30"), "2027-12-29"); // slaví dnes
});
test("vidět je přesně lead dní před oslavou", () => {
  assert.equal(giftShown("2027-01-19", 14, "2027-01-05"), false);
  assert.equal(giftShown("2027-01-19", 14, "2027-01-06"), true); // oslava 20. 1.
});
test("upozornění v 9:00 lead a 3 dny před oslavou", () => {
  const at = (due, min) => new Date(Date.parse(due + "T00:00:00Z") - min * 60000).toISOString().slice(0, 16);
  const [a, b] = giftRemind(14).split(",").map(Number);
  assert.equal(at("2027-01-19", a), "2027-01-06T09:00"); assert.equal(at("2027-01-19", b), "2027-01-17T09:00");
});
test("opakuje se každý rok", () => {
  assert.deepEqual(occurrences("yearly", "2026-02-28", "2027-01-01", "2028-12-31", "", []), ["2027-02-28", "2028-02-28"]);
});
