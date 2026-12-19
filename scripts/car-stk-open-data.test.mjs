import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import {
  canonicalizeHeader,
  inspectionKey,
  makeHeaderMap,
  normalizeDate,
  normalizeInspectionRecord,
  parseCsvLine,
  parseOdometer,
  scanCsvStream,
} from "./car-stk-open-data.mjs";

test("canonicalizes accented CSV headers", () => {
  assert.equal(canonicalizeHeader("PČV vozidla"), "PCVVOZIDLA");
});

test("parses quoted CSV values and escaped quotes", () => {
  assert.deepEqual(parseCsvLine('"STK, Praha","Protokol ""A""",123'), [
    "STK, Praha",
    'Protokol "A"',
    "123",
  ]);
});

test("normalizes STK dates and Czech odometer formatting", () => {
  assert.equal(normalizeDate("15.06.2026"), "2026-06-15");
  assert.equal(parseOdometer("123 456"), 123456);
  assert.equal(parseOdometer("123.456"), 123456);
  assert.equal(parseOdometer("1.234.567"), 1234567);
  assert.equal(parseOdometer("odhad 123456"), null);
});

test("maps ministry inspection columns to a dated odometer record", () => {
  const headers = makeHeaderMap(["PČV", "Platnost od", "Platnost do", "Stav tachometru", "Číslo protokolu"]);
  const record = normalizeInspectionRecord(
    ["00123", "2026-06-15", "2028-06-15", "123456", "AB-42"],
    headers,
  );
  assert.deepEqual(record, {
    pcv: "00123",
    validFrom: "2026-06-15",
    validUntil: "2028-06-15",
    odometer: 123456,
    protocolNumber: "AB-42",
  });
  assert.equal(inspectionKey(record), "00123|AB-42|2026-06-15|2028-06-15");
  assert.equal(inspectionKey({ ...record, odometer: 124000 }), inspectionKey(record));
});

test("rejects an inspection row without a date or odometer", () => {
  const headers = makeHeaderMap(["PČV", "Platnost od", "Stav tachometru"]);
  assert.equal(normalizeInspectionRecord(["00123", "", "123456"], headers), null);
  assert.equal(normalizeInspectionRecord(["00123", "2026-06-15", ""], headers), null);
});

test("stops scanning when the record handler requests it", async () => {
  const source = { route: "/test", requiredHeaders: [["VIN"], ["PCV"]] };
  const input = Readable.from(["VIN,PCV\nAB,1\nCD,2\nEF,3\n"]);
  const rows = [];

  const count = await scanCsvStream(input, source, (values) => {
    rows.push(values);
    return rows.length < 2;
  });

  assert.equal(count, 2);
  assert.deepEqual(rows, [["AB", "1"], ["CD", "2"]]);
});
