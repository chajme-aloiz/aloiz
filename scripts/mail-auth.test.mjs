import test from "node:test";
import assert from "node:assert/strict";
import { senderProven, mailAge } from "../lib/mail-auth.js";

const H = (o) => Object.entries(o).flatMap(([Name, v]) => [].concat(v).map((Value) => ({ Name, Value })));
test("platný podpis domény odesílatele stačí, i po přeposlání", () => {
  assert.equal(senderProven(H({ "X-Spam-Tests": "DKIM_SIGNED,DKIM_VALID,DKIM_VALID_AU,SPF_PASS" }), "jana@gmail.com"), true);
  assert.equal(senderProven(H({ "X-Spam-Tests": "DKIM_SIGNED,DKIM_VALID_AU" }), "jana@gmail.com"), true);
});
test("podpis cizí domény ani chybějící výsledky nestačí", () => {
  assert.equal(senderProven(H({ "X-Spam-Tests": "DKIM_SIGNED,DKIM_VALID,SPF_PASS", "Received-SPF": "Pass (ok) envelope-from=utok@zly.cz;" }), "jana@gmail.com"), false);
  assert.equal(senderProven([], "jana@gmail.com"), false);
  assert.equal(senderProven(undefined, "jana@gmail.com"), false);
});
test("SPF jen pro stejnou doménu", () => {
  const spf = (e) => H({ "X-Spam-Tests": "SPF_PASS", "Received-SPF": "Pass (sender SPF authorized) identity=mailfrom; client-ip=1.2.3.4; envelope-from=" + e + "; receiver=x" });
  assert.equal(senderProven(spf("jana@firma.cz"), "jana@firma.cz"), true);
  assert.equal(senderProven(spf("bounce@mail.firma.cz"), "jana@firma.cz"), true);
  assert.equal(senderProven(spf("x@firma.cz.zly.cz"), "jana@firma.cz"), false);
});
test("podstrčená druhá hlavička nepomůže", () => {
  assert.equal(senderProven(H({ "X-Spam-Tests": ["DKIM_VALID_AU", "SPF_FAIL"] }), "jana@gmail.com"), false);
});
test("stáří e-mailu", () => {
  assert.equal(mailAge("Sat, 02 Jan 2027 10:00:00 +0100", Date.parse("2027-01-02T12:00:00Z")), 3);
  assert.equal(mailAge("nesmysl"), Infinity);
});
