import test from "node:test";
import assert from "node:assert/strict";
import { mailList } from "../lib/mail-who.js";

test("správné adresy projdou, malými písmeny a bez opakování", () => {
  assert.deepEqual(mailList("Prace@Firma.cz, prace@firma.cz; jana.novak+skola@mail.example.co.uk"),
    { list: ["prace@firma.cz", "jana.novak+skola@mail.example.co.uk"], bad: [] });
  assert.deepEqual(mailList("  "), { list: [], bad: [] });
});

test("špatný tvar se vypíše, nezahodí se tiše", () => {
  assert.deepEqual(mailList("jana.example.cz, a@b.cz, jana@example, x@@y.cz, x@y..cz").bad, ["jana.example.cz", "jana@example", "x@@y.cz", "x@y..cz"]);
});
