import test from "node:test";
import assert from "node:assert/strict";
import { documentText, docxText, isWord } from "../lib/docx.js";
import { faqHit } from "../lib/faq-search.js";
import { matchAsks } from "../lib/ask-match.js";

const p = s => `<w:p w:rsidR="00A"><w:pPr><w:tabs><w:tab w:val="left" w:pos="9"/></w:tabs></w:pPr><w:r><w:t xml:space="preserve">${s}</w:t></w:r></w:p>`;

test("Word: odstavce, tabulka po řádcích, entity, prázdný odstavec", () => {
  const x = `<w:body>${p("Milí rodiče,")}<w:p w:rsidR="1"/>${p("výlet &amp; zoo &#268;áp 12.&#x20;1.")}<w:tbl><w:tr w:x="1"><w:tc>${p("Datum")}</w:tc><w:tc>${p("Cena")}${p("Kč")}</w:tc></w:tr><w:tr><w:tc>${p("12. 1.")}</w:tc><w:tc>${p("350")}</w:tc></w:tr></w:tbl>${p("Konec")}</w:body>`;
  assert.equal(documentText(x), "Milí rodiče,\n\nvýlet & zoo Čáp 12. 1.\nDatum | Cena Kč\n12. 1. | 350\nKonec");
});
test("Word: textové pole se nečte dvakrát, smazaný text vůbec", () => {
  assert.equal(documentText(`<mc:AlternateContent><mc:Choice>${p("Pole")}</mc:Choice><mc:Fallback>${p("Pole")}</mc:Fallback></mc:AlternateContent><w:p><w:del><w:r><w:delText>staré</w:delText></w:r></w:del><w:r><w:t>nové</w:t></w:r></w:p>`), "Pole\nnové");
});
test("Word: soubor bez textu nebo jiný formát ohlásí chybu", async () => {
  await assert.rejects(docxText(new File(["\xD0\xCF\x11\xE0 stary doc"], "a.doc")));
  assert.ok(isWord({name:"Dopis.DOCX", type:""}) && isWord({name:"a.doc"}) && !isWord({name:"a.pdf", type:"application/pdf"}));
});
test("Časté otázky: jiný pád, bez diakritiky, krátká slova přesně", () => {
  assert.ok(faqHit("Jak pozvu babičku nebo chůvu?", "babička"));
  assert.ok(faqHit("Pozvánka pro babičku", "pozvánky babicka"));
  assert.ok(faqHit("Nahraješ výpis", "výp"));
  assert.ok(!faqHit("Kolik stojí tarif", "babička"));
  assert.ok(!faqHit("Kolik stojí tarif", "pes"));
});
test("Na čem AI pracovala: k dotazu se najde nejbližší otázka, k ničemu jinému ne", () => {
  const asks = [{thread_id:"b", question:"Kdy je  výlet?", created_at:"2026-12-31T10:01:00Z"}, {thread_id:"a", question:"Co zítra?", created_at:"2026-12-31T10:00:50Z"}];
  const r = matchAsks([{kind:"dotaz", created_at:"2026-12-31T10:01:00.4Z"}, {kind:"dotaz", created_at:"2026-12-31T10:00:51Z"}, {kind:"dotaz", created_at:"2026-12-31T09:00:00Z"}, {kind:"text", created_at:"2026-12-31T10:01:00.4Z"}], asks);
  assert.deepEqual(r.map(x => x.question), ["Kdy je výlet?", "Co zítra?", undefined, undefined]);
  assert.equal(r[0].thread, "b");
});
