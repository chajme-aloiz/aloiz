// Stránkování dotazů (lib/rows.ts): node --test scripts/rows.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { allRows, rowsIn } from "../lib/rows.ts";

const table = Array.from({ length: 2345 }, (_, id) => ({ id, fam: "f" + (id % 230) }));
const answer = (rows, a, b) => Promise.resolve({ data: rows.slice(a, Math.min(b + 1, a + 1000)), error: null });

test("allRows načte i to, co se nevejde do 1000 řádků", async () => {
  assert.equal((await allRows((a, b) => answer(table, a, b))).length, 2345);
  assert.equal((await allRows((a, b) => answer(table.slice(0, 1000), a, b))).length, 1000);
  assert.deepEqual(await allRows((a, b) => answer([], a, b)), []);
});

test("rowsIn dělí dlouhý seznam id a nic nevynechá", async () => {
  const ids = [...new Set(table.map((x) => x.fam))], sizes = [];
  const got = await rowsIn(ids, (part, a, b) => { sizes.push(part.length); return answer(table.filter((x) => part.includes(x.fam)), a, b); });
  assert.equal(got.length, 2345);
  assert.ok(Math.max(...sizes) <= 100);
  assert.deepEqual(await rowsIn([], () => { throw new Error("bez id se neptá"); }), []);
});

test("chyba dotazu se neztratí", async () => {
  await assert.rejects(allRows(() => Promise.resolve({ data: null, error: { message: "x" } })));
});
