import test from "node:test";
import assert from "node:assert/strict";
import { CURS, curGuess, curList, curUnit } from "../lib/currencies.js";

test("výchozí měna podle země telefonu, jinak podle jazyka", () => {
  assert.equal(curGuess("es", ["es-MX", "en-US"]), "MXN");
  assert.equal(curGuess("ar", ["ar-EG"]), "EGP");
  assert.equal(curGuess("de", ["de-CH"]), "CHF");
  assert.equal(curGuess("cs", ["en-US"]), "CZK"); // telefon v angličtině neznamená dolary
  assert.equal(curGuess("en", ["en"]), "EUR");
  assert.equal(curGuess("es", ["es-419"]), "EUR");
  assert.equal(curGuess("id", []), "IDR");
});
test("seznam má každou měnu jednou a známý kód", () => {
  const known = new Set(Intl.supportedValuesOf("currency"));
  for (const c of CURS){ assert.ok(known.has(c), c); assert.ok(curUnit(c) > 0); }
  for (const l of ["cs","en","sk","pl","de","es","fr","it","pt","tr","ar","hi","id","vi","uk"]){
    const list = curList(["CZK", curGuess(l), "CZK"], l).filter(Boolean);
    assert.equal(list.length, CURS.length); assert.equal(new Set(list.map(x => x[0])).size, CURS.length);
    assert.ok(list.every(x => x[1]), l);
  }
  assert.equal(curList(["XYZ"], "cs")[0][0], "XYZ"); // uložená měna mimo seznam zůstane
});
