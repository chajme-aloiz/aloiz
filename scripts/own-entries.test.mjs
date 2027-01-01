import test from "node:test";
import assert from "node:assert/strict";
import { annCols, blockedText, doneDay, findAnn, joinSick, placesOf, pocketRow, readOwn } from "../lib/own-entries.js";

const o = { today: "2027-01-01", ids: ["me", "ema", "kuba"], self: "me", sick: ["ema", "kuba"], pocket: [{ id: "kuba", currency: "CZK" }, { id: "ema", currency: "EUR" }] };
test("narozeniny: se dnem se uloží, bez dne se aplikace doptá", () => {
  const r = readOwn({ days: [{ kind: "bday", name: " Babička ", member: "", day: 12, month: 5, year: 1950 }, { kind: "bday", name: "Teta", member: "x", day: 0, month: 0, year: 0 }, { kind: "anniv", name: "Svatba", member: "", day: 31, month: 2, year: 2999 }] }, o);
  assert.deepEqual(r.put.days, [{ kind: "bday", name: "Babička", member: "", d: 12, m: 5, y: 1950 }]);
  assert.deepEqual(r.ask, [{ m: "days", kind: "bday", name: "Teta" }, { m: "days", kind: "anniv", name: "Svatba" }]);
});
test("nemoc: bez konce, neznámé dítě, nesmyslný konec", () => {
  const r = readOwn({ sick: [{ kid: "ema", from: "", to: "2027-01-05" }, { kid: "", from: "2027-01-01", to: "" }, { kid: "kuba", from: "2027-01-03", to: "2026-01-01" }] }, o);
  assert.deepEqual(r.put.sick, [{ kid: "ema", from: "2027-01-01", to: "2027-01-05" }, { kid: "kuba", from: "2027-01-03", to: "" }]);
  assert.equal(r.ask[0].m, "sick");
  assert.equal(readOwn({ sick: [{ kid: "", from: "", to: "" }] }, { ...o, sick: ["ema"] }).put.sick[0].kid, "ema");
});
test("dárek sám pro sebe a doklad bez data se neuloží", () => {
  const r = readOwn({ gifts: [{ name: "Já", member: "me", idea: "Kolo" }, { name: "Ema", member: "ema", idea: "Brusle" }], docs: [{ kind: "passport", title: "x", who: "", until: "2031-08-03" }, { kind: "id", title: "", who: "ema", until: "2031-02-30" }] }, o);
  assert.deepEqual(r.put.gifts, [{ name: "Ema", member: "ema", idea: "Brusle" }]);
  assert.deepEqual(r.put.docs, [{ kind: "passport", title: "", who: "me", until: "2031-08-03" }]);
});
test("kapesné: jiná měna a nejasné dítě ne", () => {
  const p = x => readOwn({ pocket: [{ kid: "kuba", out: false, amount: 200, currency: "", note: "Od babičky", ...x }] }, o).put.pocket;
  assert.deepEqual(p({}), [{ kid: "kuba", out: false, amount: 200, note: "Od babičky" }]);
  assert.deepEqual(p({ currency: "EUR" }), []); assert.deepEqual(p({ kid: "" }), []); assert.deepEqual(p({ amount: 0 }), []);
});
test("pohyb: vklad podle banky, výběr nejdřív z trezoru, víc než má nejde", () => {
  const a = { currency: "CZK", bank_on: true }, moves = [{ amount: 100, stash: 0 }, { amount: 0, stash: 50 }];
  assert.deepEqual(pocketRow(a, [], { out: false, amount: 200, note: "" }), { kind: "in", amount: 200, stash: 0, note: "" });
  assert.equal(pocketRow({ ...a, bank_on: false }, [], { out: false, amount: 200, note: "" }).stash, 200);
  assert.deepEqual(pocketRow(a, moves, { out: true, amount: 70, note: "Hra" }), { kind: "out", amount: -20, stash: -50, note: "Hra" });
  assert.equal(pocketRow(a, moves, { out: true, amount: 151, note: "" }), null);
});
test("uložené narozeniny se najdou podle člena i podle jména a rok se neztratí", () => {
  const rows = [{ id: "1", kind: "bday", due_date: "2026-05-12", pay: { name: "Babička", year: 1950 } }, { id: "2", kind: "bday", due_date: "2026-04-03", pay: { name: "Emička", member: "ema", year: 0 } }];
  assert.equal(findAnn(rows, { kind: "bday", name: "babicka", member: "" }).id, "1");
  assert.equal(findAnn(rows, { kind: "bday", name: "Ema", member: "ema" }).id, "2");
  assert.equal(findAnn(rows, { kind: "anniv", name: "Babička", member: "" }), undefined);
  assert.deepEqual(annCols({ kind: "bday", name: "babička", member: "", d: 12, m: 5, y: 0 }, rows[0], "2027-01-01"), { due_date: "2026-05-12", pay: { name: "Babička", year: 1950 } });
  assert.equal(annCols({ kind: "bday", name: "Babička", member: "", d: 13, m: 5, y: 0 }, rows[0], "2027-01-01").due_date, "2026-05-13");
});
test("nemoc, která navazuje, se prodlouží", () => {
  const rows = [{ id: "s", child_id: "ema", due_date: "2026-12-30", end_date: "2026-12-31" }];
  assert.deepEqual(joinSick(rows, { kid: "ema", from: "2027-01-01", to: "2027-01-05" }), { id: "s", due_date: "2026-12-30", end_date: "2027-01-05" });
  assert.deepEqual(joinSick(rows, { kid: "ema", from: "2027-01-08", to: "" }), { id: "", due_date: "2027-01-08", end_date: "" });
  assert.deepEqual(joinSick([{ ...rows[0], end_date: "2027-01-09" }], { kid: "ema", from: "2027-01-01", to: "" }), { id: "s", due_date: "2026-12-30", end_date: "2027-01-09" });
  assert.deepEqual(joinSick([], { kid: "ema", from: "2027-01-01", to: "" }), { id: "", due_date: "2027-01-01", end_date: "" });
});
test("hotový termín opakovaného úkolu: nejbližší nesplněný", () => {
  const it = { repeat_rule: "weekly", due_date: "2026-12-03", done_dates: [] }; // čtvrtky
  assert.equal(doneDay(it, "2027-01-01"), "2026-12-31");
  assert.equal(doneDay({ ...it, done_dates: ["2026-12-31"] }, "2027-01-01"), "2027-01-07");
  assert.equal(doneDay({ repeat_rule: "", due_date: "2027-01-01" }, "2027-01-01"), "");
});
test("kde se záznam najde", () => {
  assert.deepEqual(placesOf([{ type: "udalost", title: "Výlet" }, { type: "ukol", title: "Koupit: mléko", kind: "" }, { type: "ukol", title: "Zaplatit", kind: "pay" }]), [{ m: "cal", n: 1 }, { m: "task", n: 1 }, { m: "shop", n: 1 }]);
  const t = (k, ...a) => k + (a.length ? "(" + a + ")" : "");
  assert.equal(blockedText("add.fail:docs", t), "add.fail(hl.title)"); assert.equal(blockedText("kr.plan", t), "kr.plan");
});
