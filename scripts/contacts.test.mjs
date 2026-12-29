import test from "node:test";
import assert from "node:assert/strict";
import { contactDate, dayKey, firstDay, isContacts, readContacts, validDay, yearsOn } from "../lib/contacts.js";

const card = (...l) => ["BEGIN:VCARD", ...l, "END:VCARD"].join("\r\n") + "\r\n";
const b = (name, y, m, d, kind = "bday") => ({kind, name, y, m, d});

test("data v různých zápisech", () => {
  assert.deepEqual(contactDate("1985-03-04"), {y: 1985, m: 3, d: 4});
  assert.deepEqual(contactDate("19850304T000000Z"), {y: 1985, m: 3, d: 4});
  assert.deepEqual(contactDate("--0304"), {y: 0, m: 3, d: 4});
  assert.deepEqual(contactDate("--03-04"), {y: 0, m: 3, d: 4});
  assert.deepEqual(contactDate("--02-29"), {y: 0, m: 2, d: 29});
  for (const x of ["", "1985-13-01", "1985-02-30", "3/4/1985", "circa 1800"]) assert.equal(contactDate(x), null);
  assert.ok(validDay(29, 2, 2024) && !validDay(29, 2, 2023) && !validDay(NaN, 2));
});
test("Google a iPhone vCard 3.0", () => {
  const t = card("VERSION:3.0", "FN:Jana Nováková", "N:Nováková;Jana;;;", "item1.X-ABDATE;type=pref:2010-06-05", "item1.X-ABLabel:_$!<Anniversary>!$_", "BDAY:1985-03-04")
    + card("VERSION:3.0", "N:Malý;Petr;;;", "FN:Petr Malý", "BDAY;X-APPLE-OMIT-YEAR=1604:1604-12-24", "PHOTO;ENCODING=b;TYPE=JPEG:/9j/4AAQ", " SkZJRgABAQ")
    + card("VERSION:3.0", "FN:Bez Data", "TEL:123")
    + card("VERSION:3.0", "FN:Babi\\, Olomouc", "BDAY;value=date:1950-0", " 1-02");
  assert.deepEqual(readContacts(t), [b("Babi, Olomouc", 1950, 1, 2), b("Jana Nováková", 1985, 3, 4), b("Jana Nováková", 2010, 6, 5, "anniv"), b("Petr Malý", 0, 12, 24)]);
});
test("Android vCard 2.1 s diakritikou a výročím", () => {
  const t = card("VERSION:2.1", "N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=C5=A0=C5=A5astn=C3=A1;Ji=C5=99=\r\nina;;;", "BDAY:--05-09",
    "X-ANDROID-CUSTOM:vnd.android.cursor.item/contact_event;2001-09-08;1;;;;;;;;;;;;;");
  assert.deepEqual(readContacts(t), [b("Jiřina Šťastná", 0, 5, 9), b("Jiřina Šťastná", 2001, 9, 8, "anniv")]);
});
test("CSV z Kontaktů Google, nové i starší sloupce", () => {
  const t = 'First Name,Middle Name,Last Name,Birthday,Notes,Event 1 - Label,Event 1 - Value\r\nJan,,Novák,1980-02-03,"a, ""b""\nc",Anniversary,2005-07-07\r\nEva,,Malá, --12-01,,,\r\n';
  assert.ok(isContacts(t) && !isContacts("ahoj") && isContacts("BEGIN:VCARD"));
  assert.deepEqual(readContacts(t), [b("Eva Malá", 0, 12, 1), b("Jan Novák", 1980, 2, 3), b("Jan Novák", 2005, 7, 7, "anniv")]);
  assert.deepEqual(readContacts("Name,Given Name,Family Name,Birthday\nX Y,X,Y,1999-01-01\n"), [b("X Y", 1999, 1, 1)]);
});
test("dvojí kontakt se spojí a doplní rok", () => {
  const t = card("FN:Jana", "BDAY:--0304") + card("FN:jána", "BDAY:1985-03-04");
  assert.deepEqual(readContacts(t), [b("Jana", 1985, 3, 4)]);
  assert.equal(dayKey(b("  JÁNA ", 0, 3, 4)), dayKey(b("Jana", 1985, 3, 4)));
});
test("první termín a počet let", () => {
  assert.equal(firstDay({y: 1985, m: 3, d: 4}, "2026-12-29"), "2025-03-04");
  assert.equal(firstDay({y: 2026, m: 3, d: 4}, "2026-12-29"), "2026-03-04");
  assert.equal(firstDay({y: 1988, m: 2, d: 29}, "2026-12-29"), "2024-02-29");
  assert.equal(yearsOn(1985, "2027-03-04"), 42);
  assert.equal(yearsOn(0, "2027-03-04"), 0);
});
