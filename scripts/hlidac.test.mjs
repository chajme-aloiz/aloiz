// Hlídač termínů: kdy vznikne úkol, barvy, čtení odpovědi AI a komu doklad patří
import test from "node:test";
import assert from "node:assert/strict";
import { isCycle, isHealth, docApplyBy, docOwner, docRemindFrom, docState, docTask, docTaskKey, docTaskMade, healthNext, healthNextAge, healthPlan, parseDoc } from "../lib/hlidac.js";

const pas = { kind: "passport", valid_until: "2027-03-02", remind_months: 2, task: "" };

test("úkol až s předstihem a s termínem, kdy zažádat", () => {
  assert.equal(docRemindFrom(pas), "2027-01-02");
  assert.equal(docApplyBy(pas), "2027-01-31");
  assert.equal(docTask(pas, "2027-01-01"), null);
  assert.deepEqual(docTask(pas, "2027-01-02"), { date: "2027-01-31" });
  // Na podání žádosti v klidu už je pozdě: termín je konec platnosti
  assert.deepEqual(docTask(pas, "2027-02-10"), { date: "2027-03-02" });
  assert.equal(docTask({ ...pas, remind_months: 0 }, "2027-02-10"), null);
  assert.deepEqual(docTask({ ...pas, kind: "health" }, "2027-01-02"), { date: "2027-03-02" });
});

test("ke stejné platnosti jen jeden úkol, k nové platnosti další", () => {
  const d = { ...pas, task: docTaskKey("abc", pas) };
  assert.equal(docTaskMade(d), true);
  assert.equal(docTaskMade({ ...d, valid_until: "2032-03-02" }), false);
});

test("barvy", () => {
  assert.equal(docState(pas, "2026-12-24"), "ok");
  assert.equal(docState(pas, "2027-01-02"), "warn");
  assert.equal(docState(pas, "2027-01-31"), "bad");
  assert.equal(docState(pas, "2027-05-01"), "bad");
  assert.equal(docState({ ...pas, remind_months: 0 }, "2027-01-10"), "warn");
});

test("odpověď AI: jen druh, jméno a platnost", () => {
  assert.deepEqual(parseDoc("druh: passport\njmeno: Jakub Novák\nplatnost: 2027-03-02"), { kind: "passport", name: "Jakub Novák", until: "2027-03-02" });
  assert.deepEqual(parseDoc("druh: -\njmeno: 123456789\nplatnost: 2027-02-31"), { kind: "", name: "", until: "" });
  assert.deepEqual(parseDoc(""), { kind: "", name: "", until: "" });
});

test("komu doklad patří", () => {
  const all = [{ id: "a", name: "Jana" }, { id: "b", name: "Jakub", nicks: "Kuba" }, { id: "c", name: "Ema Nováková" }];
  assert.equal(docOwner("NOVÁK JAKUB", all), "b");
  assert.equal(docOwner("Ema Nováková", all), "c");
  assert.equal(docOwner("Petr Svoboda", all), "");
  assert.equal(docOwner("Jakub", [...all, { id: "d", name: "Jakub" }]), "");
});

test("zdraví: barvy, úkol a další termín", () => {
  const p = { kind: "checkup", age: 7, valid_until: "2027-09-30", remind_months: 1, task: "" };
  assert.equal(docState(p, "2027-08-01"), "ok");
  assert.equal(docState(p, "2027-09-10"), "warn");
  assert.equal(docState(p, "2027-10-01"), "bad");
  assert.equal(docTask(p, "2027-08-29"), null);
  assert.deepEqual(docTask(p, "2027-08-30"), { date: "2027-09-30" });
  assert.deepEqual(healthNextAge(p), { age: 9, date: "2029-09-30" });
  assert.equal(healthNextAge({ ...p, age: 17 }), null);
  assert.deepEqual(healthNextAge({ ...p, kind: "vaccine", age: 5 }), { age: 10, date: "2032-09-30" });
  assert.equal(healthNext({ kind: "dentist" }, false)[0], 6);
  assert.equal(healthNext({ kind: "dentist" }, true)[0], 12);
});

test("zdraví: návrh podle věku", () => {
  const kid = healthPlan("2020-02", "2026-12-25");
  assert.deepEqual(kid.map((x) => [x.kind, x.age, x.date]), [["checkup", 7, "2027-02-28"], ["dentist", 0, "2027-01-25"], ["vaccine", 10, "2030-02-28"]]);
  assert.deepEqual(healthPlan("2025-06", "2026-12-25").map((x) => x.age), [3, 0, 5]);
  assert.deepEqual(healthPlan("", "2026-12-25").map((x) => x.kind), ["checkup", "dentist", "gyn", "vaccine"]);
});

test("domácnost: barvy, úkol a další termín", () => {
  const b = { kind: "boiler", valid_until: "2027-10-15", remind_months: 1, task: "" };
  assert.equal(isCycle(b), true); assert.equal(isHealth(b), false);
  assert.equal(docState(b, "2027-09-01"), "ok");
  assert.equal(docState(b, "2027-09-20"), "warn");
  assert.equal(docState(b, "2027-10-16"), "bad");
  assert.deepEqual(docTask(b, "2027-09-15"), { date: "2027-10-15" });
  assert.equal(healthNext(b, true)[0], 12);
  assert.equal(parseDoc("druh: boiler\njmeno: -\nplatnost: 2027-01-01").kind, "");
});
