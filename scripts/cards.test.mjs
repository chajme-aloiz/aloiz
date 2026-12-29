// node --test scripts/cards.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { CARD_SHOPS, CODE_KINDS, cardColor, cardLike, cardName, printedCode, shopInText, cardShop, cardSure, shopNames, cardWeb, cleanCode, cleanWeb, eanOk, guessKind, showCode } from "../lib/cards.js";
import { cardSvg } from "../lib/card-code.js";
import { readCard, setup } from "../lib/card-read.js";

setup({ wasmBinary: readFileSync(new URL("../node_modules/zxing-wasm/dist/reader/zxing_reader.wasm", import.meta.url)).buffer });

test("obchod podle názvu", () => {
  assert.equal(cardShop("kaufland").name, "Kaufland");
  assert.equal(cardShop("LIDL").name, "Lidl Plus");
  assert.equal(cardShop("Tesco mamka").name, "Tesco Clubcard");
  assert.equal(cardShop("dmychadlo"), null);
  assert.equal(cardWeb({ name: "Knihy Dobrovský" }), "knihydobrovsky.cz");
  assert.equal(cardWeb({ name: "mcdonald's" }), "mcdonalds.cz");
  assert.ok(cardLike({ code: "KQR00001:200000000001" }) && cardLike({ code: "4006381333931" }));
  for (const code of ["https://lidl.cz/x", "SPD*1.0*ACC:CZ12", "WIFI:S:doma;;", "BEGIN:VCARD\nN:x", "1234", ""]) assert.ok(!cardLike({ code }), code);
  assert.equal(cardName("KQR00001:200000000001"), "Kaufland"); assert.equal(cardName("123456", "Lidl"), "Lidl Plus"); assert.equal(cardName("123456"), "");
  const cs = shopNames("cs"), en = shopNames("en");
  assert.equal(new Set(cs).size, cs.length); assert.ok(cs.includes("Lidl Plus") && cs.includes("McDonald's") && !cs.includes("Migros"));
  assert.ok(en.includes("Migros") && !en.includes("Luxor")); for (const n of [...cs, ...en]) assert.equal(cardShop(n)?.name, n);
  assert.equal(printedCode("KQR00001:203100000001", "qr"), "100000001"); assert.equal(printedCode("772000000000000019", "qr"), "77200000000000001");
  assert.equal(printedCode("772000000000000019", "code128"), "772000000000000019"); assert.equal(printedCode("ABC-1", "qr"), "ABC-1");
  assert.equal(cardName("772000000000000019"), "Lidl Plus");
  assert.equal(printedCode("9969aaaaBBBBcccDx1Yz", "qr"), "Dx1Yz"); assert.equal(cardName("9969aaaaBBBBcccDx1Yz"), "Albert"); assert.equal(cardName("99691234567890123456"), "");
  const dm = "2400000000001" + "1000d5ca".repeat(20); assert.equal(printedCode(dm, "qr"), "2400000000001"); assert.equal(cardName(dm), "dm"); assert.ok(cardLike({ code: dm }));
  const at = (...x) => x.map(([text, h]) => ({ text, h }));
  assert.equal(shopInText(at(["dm zákaznická karta", 40], ["active beauty", 20])), "dm"); assert.equal(shopInText(at(["Karta Lidl Plus", 50], ["Kaufland", 20])), "Lidl Plus");
  assert.equal(shopInText(at(["Your action is required", 40], ["DM me", 30])), ""); assert.equal(shopInText(at(["McDonald's", 30])), "McDonald's");
  assert.ok(cardSure("Lidl") && !cardSure("House of Burgers") && !cardSure("Kavárna"));
  assert.equal(cardWeb({ name: "A3 Sport" }), "a3sport.cz");
  assert.equal(cardWeb({ name: "Zverimex", web: "zverimex.cz" }), "zverimex.cz");
  assert.equal(cleanWeb(" https://www.Knihy.cz/akce?x=1"), "knihy.cz"); assert.equal(cleanWeb("knihy"), "");
  assert.equal(cardColor("Knihkupectví"), cardColor("knihkupectvi"));
});
test("bílé písmo je na každé barvě karty čitelné (kontrast 4,5)", () => {
  const lum = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  for (const c of [...CARD_SHOPS.map(s => s.color), ..."abcdefghijklmnop".split("").map(cardColor)]) assert.ok(1.05 / (lum(c) + .05) >= 4.5, c);
});
test("číslo a druh kódu", () => {
  assert.ok(eanOk("4006381333931")); assert.ok(!eanOk("4006381333932"));
  assert.equal(cleanCode(" 9826 1234-5678 "), "982612345678");
  assert.equal(cleanCode("AB 12"), "AB 12");
  assert.equal(guessKind("4006381333931"), "ean13");
  assert.equal(guessKind("96385074"), "ean8");
  assert.equal(guessKind("98261234567"), "code128");
  assert.equal(showCode("9826123456789"), "9826 1234 5678 9");
  assert.equal(cardSvg("ean13", "123"), "");
});
// Co apka nakreslí, musí čtečka přečíst úplně stejně
const SAMPLE = { ean13: "4006381333931", ean8: "96385074", itf: "12345678901234", code39: "KARTA-123", code93: "KARTA 123", codabar: "A123456A", qr: "https://karta.example/ěš?id=12345" };
for (const [kind] of CODE_KINDS) test("nakreslit a přečíst: " + kind, async () => {
  const code = SAMPLE[kind] || "9826 1234567890123";
  const svg = cardSvg(kind, code);
  assert.ok(svg.includes("<svg"));
  const png = await sharp(Buffer.from(svg), { density: 220 }).extend({ top: 60, bottom: 60, left: 60, right: 60, background: "#fff" }).flatten({ background: "#fff" }).png().toBuffer();
  const out = await readCard(new Blob([png]));
  assert.deepEqual({ kind: out?.kind, code: out?.code }, { kind, code });
});
