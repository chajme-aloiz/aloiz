import test from "node:test";
import assert from "node:assert/strict";
import { rowDiff, mergeRow } from "../lib/merge-row.js";

const base = { id: "a", title: "Plavání", due_time: "15:00", done: false, done_dates: ["2027-01-01"], pay: { leave: "1", back: "2" } };
test("posílá se jen změněné pole", () => {
  assert.equal(rowDiff(base, { ...base, pay: { back: "2", leave: "1" } }), null);
  assert.deepEqual(rowDiff(base, { ...base, title: "Bazén" }), { old: { title: "Plavání" }, new: { title: "Bazén" } });
  // sloupec, který starší podoba neznala, se nepřepíše
  assert.equal(rowDiff(base, { ...base, prev: null }), null);
});
test("dva lidé mění různá pole a nic se neztratí", () => {
  assert.deepEqual(mergeRow(base, { ...base, title: "Bazén" }, { ...base, done: true, due_time: "16:00" }), { ...base, title: "Bazén", done: true, due_time: "16:00" });
  assert.equal(mergeRow(base, base, { ...base, title: "X" }).title, "X");
});
test("odškrtnuté dny opakovaného úkolu se sečtou, odebraný zmizí", () => {
  const srv = { ...base, done_dates: ["2027-01-01", "2027-01-02"] };
  assert.deepEqual(mergeRow(base, { ...base, done_dates: ["2027-01-01", "2027-01-03"] }, srv).done_dates, ["2027-01-01", "2027-01-02", "2027-01-03"]);
  assert.deepEqual(mergeRow(base, { ...base, done_dates: [] }, srv).done_dates, ["2027-01-02"]);
});
