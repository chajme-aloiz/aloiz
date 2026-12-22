import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import {
  apiPcv,
  canonicalizeHeader,
  firstColumnIn,
  inspectionNote,
  inspectionTitle,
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

const REAL_HEADERS = ["\uFEFFPČV", "Typ", "Stav", "Kód STK", "Název STK", "Platnost od", "Platnost do", "Číslo protokolu", "Aktuální"];

test("maps the real ministry inspection columns (no odometer published)", () => {
  const headers = makeHeaderMap(REAL_HEADERS);
  const record = normalizeInspectionRecord(
    parseCsvLine('4072035,P - Pravidelná,A,3619,"PRŮMYSLOVÁ 381, 53301, PARDUBICE",2010-03-18,2012-03-18,,True'),
    headers,
  );
  assert.deepEqual(record, {
    pcv: "4072035",
    validFrom: "2010-03-18",
    validUntil: "2012-03-18",
    odometer: null,
    protocolNumber: "",
    type: "P",
    typeName: "Pravidelná",
    state: "A",
    station: "PRŮMYSLOVÁ 381, 53301, PARDUBICE",
    current: true,
  });
  assert.equal(inspectionKey(record), "4072035||2010-03-18|2012-03-18");
  assert.equal(inspectionTitle(record), "Platnost STK do 2012-03-18 (registr)");
  assert.match(inspectionNote(record), /Výsledek: způsobilé\. Stanice: PRŮMYSLOVÁ 381/);
});

test("keeps an odometer if the ministry ever adds the column", () => {
  const headers = makeHeaderMap([...REAL_HEADERS, "Stav tachometru"]);
  const record = normalizeInspectionRecord(
    ["1", "P - Pravidelná", "A", "1", "STK", "2026-06-15", "2028-06-15", "AB-42", "True", "123 456"],
    headers,
  );
  assert.equal(record.odometer, 123456);
});

test("skips registration checks and rows without a date", () => {
  const headers = makeHeaderMap(REAL_HEADERS);
  assert.equal(normalizeInspectionRecord(parseCsvLine("1,E - Evidenční,Nezjištěno,1,STK,2002-01-30,2002-01-30,,True"), headers), null);
  assert.equal(normalizeInspectionRecord(parseCsvLine("1,P - Pravidelná,A,1,STK,,2002-01-30,,True"), headers), null);
  const onRequest = normalizeInspectionRecord(parseCsvLine("1,Z - Na žádost provozovatele,B,1,STK,2003-05-05,2003-06-04,,False"), headers);
  assert.equal(inspectionTitle(onRequest), "STK – na žádost provozovatele (registr)");
  assert.equal(onRequest.current, false);
});

test("filters lines by PČV in the first column", () => {
  const keep = firstColumnIn(new Set(["4072035"]));
  assert.equal(keep("4072035,P - Pravidelná,A"), true);
  assert.equal(keep("40720351,P - Pravidelná,A"), false);
  assert.equal(keep('"4072035",P'), true);
});

test("reads PČV from the Datová kostka API response", () => {
  assert.equal(apiPcv({ Data: { PCV: 4072035, VIN: "X" } }), "4072035");
  assert.equal(apiPcv({ Data: [{ Pcv: "11514891" }] }), "11514891");
  assert.equal(apiPcv({ Data: null }), "");
});

test("fails fast when required columns are missing and closes the download", async () => {
  const source = { route: "/test", requiredHeaders: [["PCV"], ["PLATNOSTOD"]] };
  const input = Readable.from(["PCV,Typ\n1,P\n"]);
  await assert.rejects(scanCsvStream(input, source, () => {}), /missing required columns \(PLATNOSTOD\)/);
  assert.equal(input.destroyed, true);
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
