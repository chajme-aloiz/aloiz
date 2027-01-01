// Web aloiz.eu: soubory v public/web odpovídají šabloně a textům, každý jazyk má všechny texty,
// obrázky existují a pravidla v next.config.ts znají stejné jazyky. node --test scripts/web.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { LANGS, page, target } from "./web/build.mjs";

const keys = l => fs.readFileSync(new URL(`./web/texty/${l}.txt`, import.meta.url), "utf8").split("\n").filter(Boolean).map(r => r.slice(0, r.indexOf(": "))).sort();

test("stránky jsou sestavené z aktuálních textů (jinak node scripts/web/build.mjs)", async () => {
  for (const l of Object.keys(LANGS)) assert.ok(fs.readFileSync(target(l), "utf8") === await page(l), `public/web/${l}.html není aktuální`);
});

test("cizí jazyky mají stejné texty jako angličtina a stejné zakroužkované údaje v dopise", () => {
  const en = keys("en");
  for (const l of Object.keys(LANGS)) if (!["cs", "sk"].includes(l)) assert.deepEqual(keys(l), en, l);
  for (const l of Object.keys(LANGS)) assert.deepEqual([...fs.readFileSync(target(l), "utf8").matchAll(/<mark data-k="(\w+)"/g)].map(m => m[1]).sort(), ["bring", "day", "time", "what"], l);
});

test("obrázky, písma a styly na stránkách existují", () => {
  for (const l of Object.keys(LANGS)) for (const [, f] of fs.readFileSync(target(l), "utf8").matchAll(/(?:src|href)="(\/(?:web|moduly)\/[^"]+)"/g)) assert.ok(fs.existsSync(new URL("../public" + f, import.meta.url)), `${l}: ${f}`);
});

test("next.config.ts zná stejné jazyky", () => {
  assert.equal(/WEB_LANGS = "([^"]+)"/.exec(fs.readFileSync(new URL("../next.config.ts", import.meta.url), "utf8"))[1], Object.keys(LANGS).join("|"));
});
