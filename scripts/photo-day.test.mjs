import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { photoDay, exifDay, nameDay } from "../lib/photo-day.js";

const jpeg = exif => { const s = sharp({create:{width:20, height:20, channels:3, background:"#69c"}}).jpeg(); return (exif ? s.withExif(exif) : s).toBuffer(); };

test("datum pořízení z EXIF má přednost před názvem", async () => {
  const b = await jpeg({IFD0:{DateTime:"2026:12:24 10:00:00"}, IFD2:{DateTimeOriginal:"2025:08:12 18:30:00"}});
  assert.equal(await photoDay(new File([b], "IMG_20240101_1.jpg")), "2025-08-12");
});
test("datum úpravy se nebere, poškozená data nevadí", async () => {
  const b = await jpeg({IFD0:{DateTime:"2026:12:24 10:00:00"}});
  assert.equal(await photoDay(new File([b], "1000012345.jpg")), "");
  const x = await jpeg({IFD2:{DateTimeOriginal:"0000:00:00 00:00:00"}});
  assert.equal(await photoDay(new File([x], "a.jpg")), "");
  for (let n = 0; n < 200; n++) exifDay(new Uint8Array(b.subarray(0, n)));
});
test("datum z názvu souboru", () => {
  assert.equal(nameDay("IMG_20250812_183000.jpg"), "2025-08-12");
  assert.equal(nameDay("IMG-20250812-WA0003.jpg"), "2025-08-12");
  assert.equal(nameDay("Screenshot_2025-08-12-18-30-00-616_com.app.jpg"), "2025-08-12");
  for (const n of ["1000012345.jpg", "20250231_1.jpg", "202508121830.jpg", "foto.jpg", ""]) assert.equal(nameDay(n), "");
});
