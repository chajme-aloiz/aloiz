import test from "node:test";
import assert from "node:assert/strict";
import { knownShop, shopKey, sortMove, sums, mergeMoves, subPayments, subCat, ahead, askGroups, isUnsorted, asideOf, compareTo, pick, realCat, liveCat, lostCat, nowCat, nowLimits, limitNews } from "../lib/expenses.js";
import { payDays, mergePlan, subTask, sameSub } from "../lib/subs.js";
import { guessSub } from "../lib/subs.js";
import { isSalary, readStatement, csvAmount, csvDate, decodeCsv, cleanName, looksPerson, hintCat } from "../lib/bank-csv.js";
import { readPdfStatement } from "../lib/bank-pdf.js";
import { isMasked, makePlan, mask, outline, readKnown, readWithPlan } from "../lib/bank-plan.js";

test("známé obchody a název pro porovnání", () => {
  assert.equal(shopKey("ALBERT 0123, s.r.o."), "albert");
  assert.equal(shopKey("Košík.cz"), "kosik cz");
  for (const [n, c] of [["ALBERT 0123", "food"], ["Lékárna Dr. Max", "health"], ["H&M", "clothes"], ["Benzina 45", "car"], ["Premiéra", ""], ["Molitan", ""], ["Studio Preclík", ""], ["ČEZ Prodej, a.s.", "adv"], ["O2 Czech Republic", "bills"], ["Netflix.com", "subs"], ["IKEA Brno", "house"], ["McDonald's Brno", "eat"], ["Hospoda U Lípy", "eat"], ["Cinema City", "fun"]]) assert.equal(knownShop(n), c, n);
});
test("oprava rodiny má přednost, příjem a vrácené peníze", () => {
  assert.equal(sortMove("Albert", -10, {albert: {c: "fun"}}), "fun");
  assert.equal(sortMove("Albert", -10, {albert: {c: "fun", ai: true}}), "food");
  assert.equal(sortMove("Alza", 500), "other");
  assert.equal(sortMove("Firma", 500), "income");
  assert.equal(sortMove("Firma", -500, {firma: {c: "income"}}), "");
  assert.equal(sortMove("constructor", -5), "");
  assert.deepEqual(sums([{amount: 1000, cur: "CZK", cat: "income"}, {amount: -300.1, cur: "CZK", cat: "food"}, {amount: 100, cur: "CZK", cat: "food"}, {amount: -5000, cur: "CZK", cat: "move"}]),
    {CZK: {in: 1000, out: 200.1, by: {food: 200.1}, inBy: {income: 1000}}});
});
const mv = (id, src, day, amount, x = {}) => ({id, src, day, amount, cur: "CZK", name: x.name || id, cat: "other", kid: "", ...x});
test("nic dvakrát: účtenka a platba kartou", () => {
  const m = mergeMoves([mv("a", "rc", "2026-12-01", -500, {cat: "clothes"}), mv("b", "csv", "2026-12-03", -500)]);
  assert.equal(m.length, 1); assert.equal(m[0].id, "b"); assert.equal(m[0].cat, "clothes"); assert.equal(m[0].also[0].id, "a");
  assert.equal(mergeMoves([mv("a", "rc", "2026-12-01", -500), mv("b", "csv", "2026-12-20", -500)]).length, 2);
  assert.equal(mergeMoves([mv("a", "rc", "2026-12-01", -500, {split: true}), mv("b", "csv", "2026-12-01", -500)]).length, 2);
  // dvě stejné platby, jedna účtenka
  assert.equal(mergeMoves([mv("a", "rc", "2026-12-01", -500), mv("b", "csv", "2026-12-01", -500), mv("c", "csv", "2026-12-02", -500)]).length, 2);
});
test("servis z Účtenek i z Auta je jednou, dvě stejné účtenky dvakrát", () => {
  assert.equal(mergeMoves([mv("a", "rc", "2026-12-01", -500, {source: "s"}), mv("b", "car", "2026-11-01", -500, {source: "s"}), mv("c", "csv", "2026-12-02", -500)]).length, 1);
  assert.equal(mergeMoves([mv("a", "rc", "2026-12-01", -50), mv("b", "rc", "2026-12-01", -50)]).length, 2);
});
test("hotovost se s kartou spojí jen podle názvu", () => {
  assert.equal(mergeMoves([mv("a", "manual", "2026-12-01", -100, {name: "Trhy"}), mv("b", "csv", "2026-12-01", -100, {name: "Kino"})]).length, 2);
  assert.equal(mergeMoves([mv("a", "manual", "2026-12-01", -100, {name: "Kino"}), mv("b", "csv", "2026-12-02", -100, {name: "Kino Lucerna"})]).length, 1);
  assert.equal(mergeMoves([mv("a", "manual", "2026-12-10", 42000, {name: "Výplata"}), mv("b", "csv", "2026-12-10", 42000, {name: "Firma"})]).length, 1);
  assert.equal(mergeMoves([mv("a", "manual", "2026-12-01", -100, {name: "Kino", cash: true}), mv("b", "csv", "2026-12-01", -100, {name: "Kino"})]).length, 2);
});
test("platby předplatného", () => {
  const days = (s, a, b) => subPayments(s, a, b).map(x => x.day);
  assert.deepEqual(days({next_pay: "2027-01-31", period: "month"}, "2026-11-01", "2026-12-31"), ["2026-11-30", "2026-12-31"]);
  assert.deepEqual(days({next_pay: "2026-10-05", period: "month"}, "2026-11-10", "2027-01-05"), ["2026-12-05", "2027-01-05"]);
  assert.deepEqual(days({next_pay: "2027-06-01", period: "year"}, "2026-11-01", "2026-12-22"), []);
  assert.deepEqual(days({next_pay: "2026-12-15", period: "month"}, "2026-12-15", "2026-12-15"), ["2026-12-15"]);
  assert.deepEqual(days({next_pay: null, period: "month"}, "2026-01-01", "2026-12-15"), []);
});
test("částky a data", () => {
  for (const [s, n] of [["1 234,50", 1234.5], ["-1.234,50", -1234.5], ["1,234.50 Kč", 1234.5], ["−99", -99], ["+5,00", 5], ["1.234.567", 1234567], ["1.500", 1500], ["2,500", 2500], ["1,50", 1.5], ["12.5", 12.5], ["-1\u00a0000,00", -1000], ["", null], ["x", null]]) assert.equal(csvAmount(s), n, s);
  for (const [s, d] of [["1.2.2026", "2026-02-01"], ["01/02/26", "2026-02-01"], ["2026-12-05 10:11:12", "2026-12-05"], ["20261205", "2026-12-05"], ["31.2.2026", ""], ["Celkem", ""]]) assert.equal(csvDate(s), d, s);
});
test("názvy a lidé", () => {
  assert.equal(cleanName("Nákup: ALBERT 0123, PRAHA, CZ, dne 1.12.2026", true), "Albert");
  assert.equal(cleanName("Částka: 500 CZK 01.12.2026, Místo: KVK SPORT 0231 BRNO", true), "Kvk Sport Brno");
  assert.equal(cleanName("SumUp *Kavarna Roh", true), "Kavarna Roh");
  assert.equal(cleanName("Jan Novák CZ6508000000192000145399"), "Jan Novák");
  assert.ok(looksPerson("NOVÁKOVÁ JANA") && looksPerson("Petr Svoboda") && looksPerson("Dvořáková") && !looksPerson("KVK SPORT"));
});
// Vzorky jsou vymyšlené podle známých hlaviček, ne skutečné výpisy
test("výpis ve stylu Fio (s úvodem)", () => {
  const r = readStatement(`\ufeff"accountId";"1234567"\n"Měna";"CZK"\n\n"ID pohybu";"Datum";"Objem";"Měna";"Protiúčet";"Název protiúčtu";"Kód banky";"VS";"Uživatelská identifikace";"Zpráva pro příjemce";"Typ"
"1";"01.12.2026";"-249,90";"CZK";"";"";"";"";"Nákup: KVK SPORT 0231, BRNO, CZ, dne 30.11.2026";"Nákup: KVK SPORT 0231, BRNO";"Platba kartou"
"2";"10.12.2026";"42300,00";"CZK";"111";"FIRMA ABC s.r.o.";"0100";"";"";"mzda 11/2026";"Příjem převodem uvnitř banky"
"3";"11.12.2026";"-1500,00";"CZK";"222";"Novák Petr";"0800";"";"tajná zpráva";"tajná zpráva";"Platba převodem uvnitř banky"
"4";"12.12.2026";"-5000,00";"CZK";"333";"";"2010";"";"";"";"Převod mezi vlastními účty"`);
  assert.deepEqual(r.rows.map(x => [x.day, x.amount, x.name, x.kind, x.ai]), [
    ["2026-12-01", -249.9, "Kvk Sport", "", true], ["2026-12-10", 42300, "FIRMA ABC s.r.o.", "", true],
    ["2026-12-11", -1500, "Novák Petr", "", false], ["2026-12-12", -5000, "", "move", false]]);
  assert.ok(!JSON.stringify(r).includes("tajná") && !JSON.stringify(r).includes("222"));
});
test("výpis ve stylu ČSOB, mBank, Air Bank a Revolut", () => {
  let r = readStatement(`číslo účtu;datum zaúčtování;částka;měna;zůstatek;číslo účtu protistrany;název účtu protistrany;označení operace;poznámka
123/0300;02.12.2026;-1249,50;CZK;55000,10;;;Transakce platební kartou;Částka: 1249,50 CZK 01.12.2026, Místo: ALBERT 0123 PRAHA
123/0300;03.12.2026;-2000;CZK;53000;99/0100;Jana Malá;Odchozí úhrada;za byt`);
  assert.deepEqual(r.rows.map(x => [x.amount, x.name, x.ai]), [[-1249.5, "Albert Praha", false], [-2000, "Jana Malá", false]]);
  r = readStatement(`#Datum uskutečnění transakce;#Datum zaúčtování transakce;#Popis transakce;#Zpráva pro příjemce;#Plátce/Příjemce;#Číslo účtu plátce/příjemce;#KS;#VS;#SS;#Částka transakce;#Účetní zůstatek po transakci;
01-12-2026;02-12-2026;PLATBA KARTOU;;"RESTAURACE U LIPY";'';;;;-890,00;1 000,00;`);
  assert.deepEqual(r.rows.map(x => [x.day, x.amount, x.cur, x.name]), [["2026-12-01", -890, "CZK", "Restaurace U Lipy"]]);
  r = readStatement(`"Datum provedení";"Směr úhrady";"Typ úhrady";"Měna účtu";"Částka v měně účtu";"Poplatek v měně účtu";"Původní částka úhrady";"Název protistrany";"Číslo účtu protistrany";"Zpráva pro příjemce";"Obchodní místo"
"05/12/2026";"Odchozí";"Platba kartou";"CZK";"-99,00";"0";"-99,00";"";"";"";"Kino Lucerna, Praha"
"06/12/2026";"Odchozí";"Výběr hotovosti z bankomatu";"CZK";"-1000,00";"0";"-1000,00";"";"";"";"Bankomat ČS"`);
  assert.deepEqual(r.rows.map(x => [x.amount, x.name, x.kind]), [[-99, "Kino Lucerna", ""], [-1000, "", "cash"]]);
  r = readStatement(`Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance
CARD_PAYMENT,Current,2026-12-01 10:00:00,2026-12-02 10:00:00,Some Shop,-12.50,0.00,EUR,COMPLETED,100.00
CARD_PAYMENT,Current,2026-12-01 10:00:00,,Other,-1.00,0.00,EUR,REVERTED,100.00`);
  assert.deepEqual(r.rows.map(x => [x.day, x.amount, x.cur, x.name, x.ai]), [["2026-12-01", -12.5, "EUR", "Some Shop", true]]);
});
test("Windows-1250 a cizí soubor", () => {
  assert.equal(decodeCsv(Uint8Array.from([0xc8, 0xe1, 0x73, 0x74, 0x6b, 0x61]).buffer), "Částka");
  assert.equal(readStatement("ahoj\nsvete").error, "format");
  assert.equal(readStatement("Datum;Částka;Název\nx;y;z").error, "empty");
});
test("předplatné a pravidelné platby zvlášť", () => {
  assert.deepEqual(["media", "software", "sport", "sub"].map(subCat), Array(4).fill("subs"));
  assert.deepEqual(["phone", "rent", "insurance", "loan", "other", ""].map(subCat), Array(6).fill("bills"));
  for (const [n, c] of [["Netflix", "media"], ["ČEZ elektřina", "energy"], ["O2 mobil", "phone"], ["Pojištění domu", "insurance"], ["Hypotéka", "loan"], ["Premium box", ""]]) assert.equal(guessSub(n), c, n);
});
test("co čeká: úkoly s platbou a pravidelné platby, tatáž jen jednou", () => {
  const subs = [{id: "n", name: "Netflix", amount: 259, currency: "CZK", period: "month", next_pay: "2026-12-05"}, {id: "e", name: "ČEZ", amount: 2300, period: "month", next_pay: "2027-01-10"}, {id: "x", name: "Končí", amount: 9, period: "month", next_pay: "2027-01-02", auto_renew: false, contract_until: "2026-12-31"}];
  const pay = (id, date, amount, more = {}) => ({id, title: id, kind: "pay", date, pay: {amount, currency: "CZK"}, ...more});
  const items = [pay("škola", "2026-12-28", 800), pay("faktura ČEZ", "2027-01-12", 2300), pay("hotovo", "2026-12-29", 5, {done: true}), pay("kroužek", "2026-12-01", 300, {repeat: "weekly", doneDates: ["2026-12-29"]}), pay("staré", "2026-11-01", 1)];
  assert.deepEqual(ahead(items, subs, "2026-12-22", "2027-01-21").map(x => x.day + " " + x.name), ["2026-12-22 kroužek", "2026-12-28 škola", "2027-01-05 Netflix", "2027-01-05 kroužek", "2027-01-10 ČEZ", "2027-01-12 kroužek", "2027-01-19 kroužek"]);
});
test("srovnání: běžící měsíc ke stejnému dni, uzavřený celý", () => {
  assert.deepEqual(compareTo("2027-01", "2027-01-09"), {prev: "2026-12", day: "09"});
  assert.deepEqual(compareTo("2026-12", "2027-01-09"), {prev: "2026-11", day: "31"});
});
test("výběr pohybů podle otázky", () => {
  const m = (day, amount, name, cat, kid = "") => ({day, amount, name, cat, kid, cur: "CZK"});
  const list = [m("2026-09-01", -100, "H&M", "clothes", "k"), m("2026-10-01", 30, "H&M Praha", "clothes", "k"), m("2026-10-02", -50, "Lidl", "food"), m("2026-10-03", 900, "Firma", "income"), m("2026-10-04", -500, "Převod", "move"), m("2027-01-01", -7, "Lidl", "food")];
  const q = {from: "2026-09-01", to: "2026-12-31", type: "out", cat: "", kid: "", shop: ""}, sum = x => pick(list, {...q, ...x}).reduce((n, y) => n + y.amount, 0);
  assert.deepEqual([sum({}), sum({kid: "k"}), sum({shop: "Lidl"}), sum({cat: "clothes"}), sum({type: "in"}), sum({type: "left"})], [-120, -70, -50, -70, 900, 780]);
});
test("mBank: úvod výpisu, vlastní převody, adresa ve jménu, úroky", () => {
  const text = `mBank S.A., organizační složka
#Měna účtu:;
CZK;
#Přehled obratů na účtu za zvolené obdobi;#Počet operací;#Částka;
Debetní položky;2;1 500,00 CZK;

;;;;;;#Počáteční zůstatek:;9 000,00 CZK;

#Datum zaúčtování transakce;#Datum uskutečnění transakce;#Popis transakce;#Zpráva pro příjemce;#Plátce/Příjemce;#Číslo účtu plátce/příjemce;#KS;#VS;#SS;#Částka transakce;#Účetní zůstatek po transakci;
03-11-2026;03-11-2026;VLASTNÍ PŘEVOD;"PLATBA";"EVA VZOROVÁ DLOUHÁ 12/3                    110 00 PRAHA ";'111-222/6210';;;;-1 000,00;8 000,00;
04-11-2026;04-11-2026;ODCHOZÍ PLATBA;"TAJNÁ ZPRÁVA";"EVA VZOROVÁ DLOUHÁ 12/3                    110 00 PRAHA ";'111-333/0800';;;;-500,00;7 500,00;
30-11-2026;01-12-2026;PŘIPSÁNÍ ÚROKŮ;"";"  ";'';;;;196,74;7 696,74;
30-11-2026;01-12-2026;DAŇ Z PŘIPSÁNÍ ÚROKU;"";"  ";'';;;;-29,51;7 667,23;

;;;;;;#Konečný zůstatek:;7 667,23 CZK;`;
  const res = readStatement(text);
  assert.equal(res.skipped, 0);
  assert.deepEqual(res.rows.map(x => [x.day, x.amount, x.name, x.kind, x.ai]), [["2026-11-03", -1000, "Eva Vzorová", "move", false], ["2026-11-04", -500, "Eva Vzorová", "", false],
    ["2026-11-30", 196.74, "Připsání úroků", "", false], ["2026-11-30", -29.51, "Daň z připsání úroku", "tax", false]]);
});
// Vymyšlený výpis se stejným rozvržením jako skutečný z běžného účtu mBank
const HEAD = "#Klient;\nEVA VZOROVÁ;\nDLOUHÁ 12/3;\n\n#Měna účtu:;\nCZK;\n\n#Datum zaúčtování transakce;#Datum uskutečnění transakce;#Popis transakce;#Zpráva pro příjemce;#Plátce/Příjemce;#Číslo účtu plátce/příjemce;#KS;#VS;#SS;#Částka transakce;#Účetní zůstatek po transakci;\n";
const MOVES = [
  ["PLATBA KARTOU", "Lidl dekuje za naku/Praha 15", "", "", -100, "Lidl", "", "food"],
  ["PLATBA KARTOU", "NORMA 7059         /PRAHA 10 H", "", "", -59.3, "Norma", "", "food"],
  ["PLATBA KARTOU", "DEKUJEME, ROHLIK.CZ/Prague 8", "", "", -1563.8, "Rohlik.Cz", "", "food"],
  ["PLATBA KARTOU", "WWW.O2.SK/DOBIJANIE/WWW.O2.SK/", "", "", -195.91, "Www.O2.Sk/Dobijanie", "", "bills"],
  ["POS VRÁCENÍ ZBOŽÍ", "NEZNAMY KRAM       /Brno", "", "", 50, "Neznamy Kram", "", "income"],
  ["PŘÍCHOZÍ PLATBA Z MBANK", "TAJNÁ ZPRÁVA", "EVA VZOROVÁ", "670100-1111111111/6210", 5000, "Eva Vzorová", "move", "income"],
  ["ODCHOZÍ OKAMŽITÁ PLATBA", "TAJNÁ ZPRÁVA", "KLARKA N.", "000131-1111111111/0100", -700, "Klarka N.", "", ""],
  ["ÚVĚR - ÚHRADA SPLÁTKY", "UG 01234567/2024", "", "", -27912.97, "Úvěr - úhrada splátky", "", "bills"],
  ["VÝBĚR Z BANKOMATU", "CESKA SPORITELNA, A/PRAHA", "", "", -1600, "", "cash", ""],
];
const cz = n => n.toLocaleString("cs-CZ", {minimumFractionDigits: 2}).replace("−", "-"), cardText = m => m[2] || m[0].startsWith("ÚVĚR") ? m[1] : m[1] + "      DATUM PROVEDENÍ TRANSAKCE: 2026-11-30";
test("mBank běžný účet: obchod z platby kartou, vlastní jméno je převod, splátka úvěru", () => {
  const res = readStatement(HEAD + MOVES.map(m => `01-12-2026;01-12-2026;${m[0]};"${cardText(m)}";"${m[2]}  ";'${m[3]}';;;;${cz(m[4])};0,00;`).join("\n"));
  assert.deepEqual(res.rows.map(x => [x.amount, x.name, x.kind, sortMove(x.name, x.amount)]), MOVES.map(m => m.slice(4)));
  assert.deepEqual(res.rows.map(x => !!x.back), MOVES.map(m => m[0].startsWith("POS")));
  assert.ok(!/TAJN|tajn/i.test(JSON.stringify(res)));
});
const pdfOf = (moves, end) => {
  const at = (x, y, s) => ({x, y, w: s.length * 4, s}), pages = [[at(326, 700, "EVA VZOROVÁ"), at(40, 574, "Měna účtu"), at(210, 574, "CZK"), at(44, 450, "Počáteční zůstatek:"), at(500, 450, "30 000,00 CZK"), at(44, 433, "Datum"), at(162, 433, "Popis transakce"), at(414, 433, "Částka")]];
  let y = 400, left = 30000;
  for (const m of moves){
    if (y < 100){ pages.at(-1).push(at(518, 31, "Strana : " + pages.length)); pages.push([at(44, 742, "Datum"), at(162, 742, "Popis transakce")]); y = 706; }
    left = Math.round((left + m[4]) * 100) / 100;
    pages.at(-1).push(at(51, y, "01.12.2026"), at(110, y, "01.12.2026"), at(162, y, m[0]), at(441, y, cz(m[4])), at(520, y, cz(left)));
    const more = m[2] ? [m[2], m[3], m[1]] : cardText(m).replace(/ +/g, " ").split(/(?<=PROVEDENÍ) /);
    more.forEach((s, k) => pages.at(-1).push(at(162, y - 10 * (k + 1), s))); y -= 50;
  }
  pages.at(-1).push(at(44, y, "Konečný zůstatek:"), at(500, y, cz(end ?? left) + " CZK"), at(40, y - 20, "Prosíme o kontrolu uvedených údajů."));
  return pages;
};
test("výpis v PDF dá totéž co CSV, nesedící zůstatek se odmítne", () => {
  const csv = readStatement(HEAD + MOVES.map(m => `01-12-2026;01-12-2026;${m[0]};"${cardText(m)}";"${m[2]}  ";'${m[3]}';;;;${cz(m[4])};0,00;`).join("\n"));
  assert.deepEqual(readPdfStatement(pdfOf(MOVES)), csv);
  assert.equal(readPdfStatement(pdfOf(MOVES, 1)).error, "pdf");
  assert.equal(readPdfStatement(pdfOf([])).error, "empty");
  assert.equal(readPdfStatement([[]]).error, "scan");
  assert.equal(readPdfStatement([[{x: 1, y: 1, w: 50, s: "Pozvánka na besídku"}]]).error, "pdf");
});
test("vlastní kategorie: příjem i výdaj, smazaná spadne do Ostatních", () => {
  const own = [{id: "c-00000001", name: "Pes"}, {id: "i-00000001", name: "Výplata"}];
  assert.deepEqual(["c-00000001", "i-00000001", "c-00000009", "i-00000009", "food", "", "i-work"].map(c => realCat(c, own)), ["c-00000001", "i-00000001", "other", "income", "food", "", "i-work"]);
  assert.equal(sortMove("Firma", -5, {firma: {c: "i-00000001"}}), "");
  assert.equal(sortMove("Firma", 5, {firma: {c: "i-00000001"}}), "i-00000001");
  const list = [{day: "2026-12-01", amount: 900, cur: "CZK", cat: "i-00000001", name: "Firma"}, {day: "2026-12-01", amount: -50, cur: "CZK", cat: "c-00000001", name: "Granule"}];
  assert.deepEqual(sums(list), {CZK: {in: 900, out: 50, by: {"c-00000001": 50}, inBy: {"i-00000001": 900}}});
  assert.deepEqual(pick(list, {from: "2026-01-01", to: "2026-12-31", type: "in", cat: "i-00000001"}).length, 1);
});
// Vymyšlený výpis s rozvržením Raiffeisenbank: tři patra v řádku, desetinná tečka, poplatek před částkou
const RB = close => {
  const at = (x, y, s, r) => ({x: r ? r - s.length * 4 : x, y, w: s.length * 4, s});
  return [[at(35, 708, "Název účtu:"), at(216, 708, "Eva Vzorová"), at(35, 651, "Počáteční zůstatek:"), at(0, 651, "1 000.00", 273), at(35, 606, "Konečný zůstatek:"), at(0, 606, close, 273),
    at(38, 509, "Datum"), at(100, 509, "Kategorie transakce"), at(208, 509, "Typ transakce"), at(362, 509, "VS"), at(440, 509, "Poplatek"), at(0, 509, "Částka", 557),
    at(38, 496, "Valuta"), at(100, 496, "Číslo protiúčtu"), at(208, 496, "Zpráva"), at(362, 496, "KS"), at(0, 496, "Původní částka", 557),
    at(38, 482, "Kód transakce"), at(100, 482, "Název protiúčtu"), at(208, 482, "Poznámka"), at(362, 482, "SS"), at(0, 482, "Kurz", 557),
    at(38, 464, "26. 11. 2026"), at(100, 464, "Platba"), at(208, 464, "Příchozí úhrada"), at(362, 464, "2611553669"), at(0, 464, "9 730.00 CZK", 557),
    at(38, 453, "26. 11. 2026"), at(100, 453, "1111111111/0800"), at(208, 453, "VS:2611553669"), at(38, 442, "9823243425"), at(100, 442, "Firma Vzor s.r.o."), at(208, 442, "TAJNÁ ZPRÁVA"),
    at(38, 420, "29. 11. 2026"), at(100, 420, "Platba kartou"), at(208, 420, "Platba na internetu"), at(0, 420, "0.00 CZK", 479), at(0, 420, "-140.30 CZK", 557),
    at(38, 408, "27. 11. 2026"), at(208, 408, "KS:1178"), at(362, 408, "1178"), at(0, 408, "-6.05 USD", 557), at(38, 397, "9832775803"), at(100, 397, "EVA VZOROVÁ"), at(208, 398, "PK: 516872XXXXXX0000"), at(0, 397, "23.19 CZK/USD", 557), at(208, 390, "6,05 USD;NETFLIX.COM; DUBLIN 4; IRL"),
    at(38, 370, "30. 11. 2026"), at(100, 370, "Platba"), at(208, 370, "Odchozí úhrada"), at(0, 370, "-500.00 CZK", 557), at(38, 359, "30. 11. 2026"), at(100, 359, "2222222222/0100"), at(38, 348, "9832775804"), at(100, 348, "VZOROVÁ EVA"),
    at(35, 310, "Zpráva pro klienta")]];
};
test("výpis v PDF z Raiffeisenbank", () => {
  const res = readPdfStatement(RB("10 089.70"));
  assert.deepEqual(res.rows?.map(x => [x.day, x.amount, x.cur, x.name, x.kind]), [["2026-11-26", 9730, "CZK", "Firma Vzor s.r.o.", ""], ["2026-11-29", -140.3, "CZK", "Netflix.Com", ""], ["2026-11-30", -500, "CZK", "Vzorová Eva", "move"]]);
  assert.ok(!/TAJN|tajn|516872|1111/i.test(JSON.stringify(res)));
  assert.equal(readPdfStatement(RB("9.70")).error, "pdf");
});
// Vymyšlený výpis s rozvržením Air Bank: dvě patra hlavičky, dva údaje na řádku se zůstatkem, poplatek za částkou
const AB = (close, fee = "0,00") => {
  const at = (x, y, s, r) => ({x: r ? r - s.length * 4 : x, y, w: s.length * 4, s});
  const move = (y, amount, rows, f = "0,00") => [at(0, y, amount, 520), at(0, y, f, 563), ...rows.flatMap(([x, ...lines]) => lines.map((s, k) => at(x, y - 12 * k, s)))];
  return [[at(371, 691, "Eva Vzorová"), at(258, 501, "Měna:"), at(289, 501, "EUR"), at(60, 449, "Počáteční zůstatek:"), at(0, 449, "100,00", 224), at(258, 449, "Připsáno na účet:"), at(0, 449, "20 000,00", 394),
    at(60, 431, "Konečný zůstatek:"), at(0, 431, close, 224), at(258, 431, "Odepsáno z účtu:"), at(0, 431, "655,00", 394),
    at(60, 394, "Zaúčtování"), at(106, 394, "Typ"), at(184, 394, "Název"), at(60, 384, "Provedení"), at(106, 384, "Kód transakce"), at(184, 384, "Číslo účtu / debetní karty"), at(323, 384, "Detaily"), at(0, 384, "Částka EUR", 523), at(0, 384, "Poplatky", 564),
    ...move(370, "10 000,00", [[61, "28.10.2026", "28.10.2026"], [109, "Příchozí SEPA", "úhrada", "172613088832"], [187, "FIRMA VZOR", "s.r.o.", "SK7656000000001111111111 /", "KOMASK2XXXX"], [325, "PRIMA BANKA", "OFFICE / SVK", "SHA", "TAJNÁ ZPRÁVA"]]),
    ...move(310, "-255,00", [[61, "29.10.2026", "28.10.2026"], [109, "Odchozí", "úhrada", "172613088833"], [187, "Eva Vzorová", "1111111111 / 0800"], [325, "TAJNÁ ZPRÁVA"]], fee),
    ...move(260, "-400,00", [[61, "30.10.2026", "29.10.2026"], [109, "Platba kartou", "174952712752"], [187, "Eva Vzorová", "516844******0000"], [325, "Revolut**0000* 1 SIR JOHN", "QUAY, Dublin, D02 R296,", "D"]]),
    at(60, 200, "Vklad na tomto účtu podléhá ochraně")]];
};
test("výpis v PDF z Air Bank, poplatek zvlášť", () => {
  const want = [["2026-10-28", 10000, "EUR", "Firma Vzor s.r.o.", ""], ["2026-10-29", -255, "EUR", "Eva Vzorová", "move"], ["2026-10-30", -400, "EUR", "Revolut", ""]], got = r => r.rows?.map(x => [x.day, x.amount, x.cur, x.name, x.kind]);
  const res = readPdfStatement(AB("9 445,00"));
  assert.deepEqual(got(res).map(x => [...x.slice(0, 3), x[3].toLowerCase(), x[4]]), want.map(x => [...x.slice(0, 3), x[3].toLowerCase(), x[4]]));
  assert.ok(!/TAJN|tajn|1111|KOMA|516844/i.test(JSON.stringify(res)));
  const fee = readPdfStatement(AB("9 435,00", "10,00"));
  assert.deepEqual(fee.rows?.map(x => [x.amount, x.kind]), [[10000, ""], [-255, "move"], [-10, "fee"], [-400, ""]]);
  assert.equal(readPdfStatement(AB("1,00", "10,00")).error, "pdf");
});
// Vymyšlený výpis s rozvržením ČSOB: datum bez roku, druh pohybu a pod ním účet nebo „Místo:“ v jednom sloupci
const CS = close => {
  const at = (x, y, s, r) => ({x: r ? r - s.length * 4 : x, y, w: s.length * 4, s});
  const move = (y, day, type, name, amount, left, rows) => [at(34, y, day), at(63, y, type), ...(name ? [at(227, y, name)] : []), at(401, y, "251"), at(0, y, amount, 489), at(0, y, left, 561), ...rows.flatMap(([a, b], k) => [...(a ? [at(63, y - 9.5 * (k + 1), a)] : []), ...(b ? [at(227, y - 9.5 * (k + 1), b)] : [])])];
  return [[at(34, 762, "Období:"), at(97, 762, "1. 12. 2026 - 31. 1. 2027"), at(34, 739, "Název účtu:"), at(97, 739, "Eva Vzorová"), at(34, 646, "Měna:"), at(97, 646, "CZK"),
    at(312, 522, "Počáteční zůstatek:"), at(0, 522, "100,00", 558), at(312, 511, "Konečný zůstatek:"), at(0, 511, close, 558),
    {x: 34, y: 423, w: 24, s: "Datum"}, at(63, 423, "Označení platby"), at(227, 423, "Název protiúčtu"), at(378, 423, "Identifikace"), at(0, 423, "Částka", 489), at(0, 423, "Zůstatek", 561),
    at(34, 414, "Valuta"), at(63, 414, "Protiúčet nebo poznámka"), at(227, 414, "VS"), at(306, 414, "KS"), at(362, 414, "SS"),
    ...move(400, "29.12.", "Transakce platební kartou", "", "-90,00", "10,00", [["", "205000273"], ["Místo: PEKARNA VZOR", "Praha 10"], ["Částka: 90 CZK 27.12.2026"]]),
    ...move(350, "02.01.", "Příchozí úhrada", "FIRMA VZOR s.r.o.", "1 000,00", "1 010,00", [["0000111111/5500", "7711111111"], ["TAJNÁ ZPRÁVA"]]),
    ...move(300, "03.01.", "Příchozí úhrada na kartu", "", "50,00", "1 060,00", [["", "206000327"], ["Částka: 50 CZK 03.01.2027", "Jan Vzorný"], ["MC MoneySend"]]),
    ...move(250, "04.01.", "Odchozí úhrada", "Eva Vzorová", "-60,00", "1 000,00", [["222222/2700", "2222222"]]),
    at(34, 200, "Vklad na tomto účtu podléhá ochraně")]];
};
test("výpis v PDF z ČSOB přes Nový rok", () => {
  const res = readPdfStatement(CS("1 000,00"));
  assert.deepEqual(res.rows?.map(x => [x.day, x.amount, x.cur, x.name.toLowerCase(), x.kind]), [["2026-12-27", -90, "CZK", "pekarna vzor", ""], ["2027-01-02", 1000, "CZK", "firma vzor s.r.o.", ""], ["2027-01-03", 50, "CZK", "jan vzorný", ""], ["2027-01-04", -60, "CZK", "eva vzorová", "move"]]);
  // Peníze poslané na kartu jsou příjem, ne vrácená platba
  assert.ok(!res.rows[2].back);
  assert.ok(!/TAJN|1111|2222|Praha/i.test(JSON.stringify(res)));
  assert.equal(readPdfStatement(CS("1 001,00")).error, "pdf");
});
test("neznámá banka: AI vidí jen začerněný výpis", () => {
  const o = outline(CS("1 000,00")), text = JSON.stringify(o.map(l => l.c.map(c => c[2])));
  assert.ok(isMasked(o));
  assert.ok(!/Vzor|Eva|Jan|TAJN|PEKARNA|Money|[0-8]/i.test(text));
  assert.match(text, /Počáteční zůstatek/);
  assert.equal(mask("Jan Nový"), "xxx xxxx");
  assert.equal(mask("3. listopadu 2026"), "9. listopadu 9999");
  assert.equal(mask("-1 234,50 CZK"), "-9 999,99 CZK");
  assert.ok(!isMasked([{n: 1, p: 1, c: [[0, 9, "Eva"]]}]));
});
test("neznámá banka: pohyby podle plánu od AI, jen když sedí zůstatky", () => {
  const r = (x1, x2) => ({x1, x2}), at = (line, x1, x2) => ({line, x1, x2}), pages = CS("1 000,00"), n = s => outline(pages).find(l => l.c.some(c => c[2].startsWith(s))).n;
  const ai = {day: r(34, 58), amount: r(440, 490), out: r(0, 0), in: r(0, 0), left: r(520, 562), name: at(0, 227, 370), type: at(0, 63, 200), card: at(2, 63, 200), open: {n: n("Počáteční"), x: 534}, close: {n: n("Konečný"), x: 526}};
  const plan = JSON.parse(JSON.stringify(makePlan(pages, ai)));
  assert.ok(!/Vzor|Eva/.test(JSON.stringify(plan)));
  assert.deepEqual(readWithPlan(pages, plan).rows?.map(x => [x.day, x.amount, x.name.toLowerCase(), x.kind]).filter(x => x[1] !== 50), [["2026-12-29", -90, "pekarna vzor", ""], ["2027-01-02", 1000, "firma vzor s.r.o.", ""], ["2027-01-04", -60, "eva vzorová", "move"]]);
  assert.equal(readWithPlan(CS("999,00"), plan).error, "pdf");
  assert.equal(readWithPlan(pages, {...plan, amount: plan.left}).error, "pdf");
  // Zvlášť sloupec odchozích a příchozích, měsíc slovem, částka se znaménkem měny
  const c = (x, y, s) => ({x, y, w: s.length * 4, s});
  const rev = [[c(40, 700, "Opening balance"), c(300, 700, "€100.00"), c(40, 680, "Closing balance"), c(300, 680, "€1,080.00"), c(40, 640, "Date"), c(120, 640, "Description"), c(300, 640, "Money out"), c(400, 640, "Money in"),
    c(40, 620, "Nov 3, 2026"), c(120, 620, "Shop Vzor"), c(300, 620, "€20.00"), c(40, 600, "Nov 4, 2026"), c(120, 600, "Firma Vzor"), c(400, 600, "€1,000.00")]];
  const p2 = makePlan(rev, {day: r(40, 90), amount: r(0, 0), out: r(295, 345), in: r(395, 445), left: r(0, 0), name: at(0, 120, 290), type: at(0, 0, 0), card: at(0, 0, 0), open: {n: 1, x: 300}, close: {n: 2, x: 300}});
  assert.deepEqual(readWithPlan(rev, p2).rows?.map(x => [x.day, x.amount, x.cur, x.name]), [["2026-11-03", -20, "EUR", "Shop Vzor"], ["2026-11-04", 1000, "EUR", "Firma Vzor"]]);
});
test("neznámá banka: platba na internetu je nákup, ne převod na jméno držitele karty", () => {
  const c = (x, y, s) => ({x, y, w: s.length * 4, s}), r = (x1, x2) => ({x1, x2}), at = (line, x1, x2) => ({line, x1, x2});
  const pg = [[c(40, 720, "Eva Vzorová"), c(40, 700, "Počáteční zůstatek"), c(300, 700, "100,00"), c(40, 680, "Konečný zůstatek"), c(300, 680, "80,00"), c(40, 640, "3. 11. 2026"), c(120, 640, "Platba na internetu"), c(300, 640, "-20,00"), c(120, 628, "Eva Vzorová"), c(120, 616, "Obchod Vzor")]];
  const plan = makePlan(pg, {day: r(40, 90), amount: r(290, 330), out: r(0, 0), in: r(0, 0), left: r(0, 0), name: at(1, 120, 280), type: at(0, 120, 280), card: at(2, 120, 280), open: {n: 2, x: 300}, close: {n: 3, x: 300}});
  assert.deepEqual(readWithPlan(pg, plan).rows?.map(x => [x.name, x.kind]), [["Obchod Vzor", ""]]);
});
// Vymyšlený výpis s rozvržením Revolutu: oba zůstatky na jednom řádku, zvlášť odchozí a příchozí peníze
const REV = close => {
  const c = (x, y, s) => ({x, y, w: s.length * 4, s}), row = (y, day, what, out, inn, left, ...under) => [c(43, y, day), c(125, y, what), ...(out ? [c(335, y, out)] : []), ...(inn ? [c(417, y, inn)] : []), c(507, y, left), ...under.map((s, k) => c(125, y - 7 * (k + 1), s))];
  return [[c(447, 757, "Výpis v CZK"), c(40, 689, "EVA VZOROVÁ"), c(516, 573, "Závěrečný"), c(43, 567, "Produkt"), c(253, 567, "Počáteční zůstatek"), c(335, 567, "Odchozí peníze"), c(417, 567, "Příchozí peníze"), c(524, 561, "zůstatek"),
    c(43, 542, "Účet (běžný účet)"), c(253, 542, "80,00 CZK"), c(335, 542, "754,88 CZK"), c(417, 542, "1 500,00 CZK"), c(507, 542, close),
    c(43, 432, "Datum"), c(125, 432, "Popis"), c(335, 432, "Odchozí peníze"), c(417, 432, "Příchozí peníze"), c(523, 432, "Zůstatek"),
    ...row(413, "16. 9. 2026", "Dobití Google Pay kartou *0000", "", "1 000,00 CZK", "1 080,00 CZK", "Od: *0000"),
    ...row(389, "17. 9. 2026", "Molitan Vzor", "150,00 CZK", "", "930,00 CZK", "Komu: Molitan Vzor, Praha", "Karta: 111111******0000"),
    ...row(341, "23. 11. 2026", "EVA VZOROVÁ", "604,88 CZK", "", "325,12 CZK", "Reference: TAJNÉ", "Poplatek: 4,88 CZK"),
    ...row(259, "27. 11. 2026", "Převod od uživatele JAN VZORNÝ", "", "500,00 CZK", "825,12 CZK", "Reference: TAJNÉ")]];
};
test("výpis v PDF z Revolutu bez AI i podle plánu od AI", () => {
  const want = [["2026-09-16", 1000, "move"], ["2026-09-17", -150, "", "molitan vzor"], ["2026-11-23", -600, "move"], ["2026-11-23", -4.88, "fee"], ["2026-11-27", 500, "", "jan vzorný"]];
  const got = x => x.rows?.map(m => m.kind ? [m.day, m.amount, m.kind] : [m.day, m.amount, m.kind, m.name.toLowerCase()]), res = readKnown(REV("825,12 CZK"), "EUR");
  assert.deepEqual(got(res), want);
  assert.ok(res.rows.every(m => m.cur === "CZK") && res.rows[1].ai && !/TAJN|1111/.test(JSON.stringify(res)));
  assert.equal(readKnown(REV("999,00 CZK"), "CZK").error, "pdf");
  const r = (x1, x2) => ({x1, x2}), pages = REV("825,12 CZK"), n = outline(pages).find(l => l.c.length === 5 && l.c[0][2].startsWith("Účet")).n, zt = {line: 0, x1: 0, x2: 0}, at = {line: 0, x1: 125, x2: 330};
  const ai = {day: r(43, 90), amount: r(0, 0), out: r(335, 391), in: r(417, 473), left: r(0, 0), name: at, type: zt, card: zt, open: {n, x: 253}, close: {n, x: 507}};
  assert.deepEqual(got(readWithPlan(pages, makePlan(pages, ai))), want);
  assert.deepEqual(got(readWithPlan(pages, makePlan(pages, {...ai, type: at}))), want);
});
// Vymyšlený výpis s rozvržením České spořitelny: čtyři patra hlavičky, obchod na řádku „d.tran.“ oddělený mezerami
const SP = (close, split) => {
  const c = (x, y, s, r) => ({x: r ? r - s.length * 4 : x, y, w: s.length * 4, s});
  const head = y => [c(48, y, "Zaúčtováno"), c(100, y, "Položka"), c(244, y, "Číslo protiúčtu"), c(398, y, "Variabilní symbol"), c(0, y, "Částka", 547), c(48, y - 10, "Provedeno"), c(244, y - 10, "Název protiúčtu"), c(398, y - 10, "Konstantní symbol"),
    c(100, y - 19, "Částka obratu cizí měny"), c(244, y - 19, "Kurz měny obratu / Kurz měny účtu"), c(398, y - 19, "Specifický symbol"), c(100, y - 29, "Popis")];
  const card = (y, day, amount, tran, city, shop) => [c(48, y, day), c(100, y, "Platba kartou"), c(398, y, "30012026"), c(0, y, amount, 546), c(398, y - 10, "1178"), c(398, y - 20, "4500000000"), c(100, y - 33, "XXXXXXXXXXXX0000 d.tran." + tran),
    ...(split ? [c(326, y - 33, "CZ  " + city), c(392, y - 33, shop)] : [c(326, y - 33, "CZ  " + city + "      " + shop)]), c(100, y - 43, "CZK        " + amount.slice(1) + " d.zúč. " + day), c(326, y - 43, "částka v Kč:"), c(390, y - 43, amount.slice(1))];
  return [[c(400, 760, "EVA VZOROVÁ"), c(43, 640, "Počáteční zůstatek:"), c(0, 640, "9 765.40", 248), c(43, 611, "Konečný zůstatek:"), c(0, 611, close, 248), c(43, 592, "Disponibilní zůstatek:"), c(0, 592, "19 785.20", 248),
    c(49, 568, "PŘEHLED POHYBŮ NA ÚČTU"), c(244, 568, "Počáteční zůstatek:"), c(0, 568, "9 765.40", 547), ...head(555), ...card(511, "01.02.2026", "-159.00", "30.01.2026", "Praha 1", "www.vzor.cz"),
    c(48, 456, "06.02.2026"), c(100, 456, "Vklad hotovosti přes bankomat"), c(398, 456, "6022026"), c(0, 456, "+2 500.00", 546), c(398, 446, "2022000000"), c(100, 434, "vloženo v ATM 0000"), c(326, 434, "414000XXXXXX0000 dne 06022026"), c(100, 423, "Praha,Vzorová 1/1"), c(43, 300, "Vzorová spořitelna, a.s."), c(480, 300, "Pokračování na další straně")],
    [...head(700), ...card(656, "07.02.2026", "-9.90", "05.02.2026", "Praha 18", "Lidl dekuje za"), c(48, 601, "07.02.2026"), c(100, 601, "Tuzemská odchozí úhrada"), c(244, 601, "2000000004/6000"), c(398, 601, "8384"), c(0, 601, "-900.00", 546), c(100, 591, "okamžitá"), c(244, 591, "Jan Vzorný"), c(398, 582, "411"), c(100, 570, "TAJNÁ ZPRÁVA (ubytování)"), c(100, 559, "07.02.2026")]];
};
test("výpis v PDF z České spořitelny", () => {
  for (const split of [false, true]){
    const res = readPdfStatement(SP("11 196.50", split));
    assert.deepEqual(res.rows?.map(x => [x.day, x.amount, x.name.toLowerCase(), x.kind]), [["2026-01-30", -159, "www.vzor.cz", ""], ["2026-02-06", 2500, "", ""], ["2026-02-05", -9.9, "lidl", ""], ["2026-02-07", -900, "jan vzorný", ""]]);
    assert.ok(!/TAJN|0000|Praha/.test(JSON.stringify(res)));
  }
  assert.equal(readPdfStatement(SP("11 196.60")).error, "pdf");
});
test("na co se zeptat po výpisu: nejvýš pět obchodů, nejdřív ty nejdražší", () => {
  const list = [mv("a", "csv", "2026-12-01", -100, {name: "Alfa 1"}), mv("b", "csv", "2026-12-02", -300, {name: "Alfa 2"}), mv("c", "csv", "2026-12-02", -50, {name: ""}), ...[1, 2, 3, 4, 5].map(k => mv("x" + k, "csv", "2026-12-03", -k, {name: "Obchod " + "abcde"[k - 1]}))];
  const g = askGroups(list);
  assert.equal(g.length, 5); assert.deepEqual([g[0].name, g[0].n, g[0].sum, g[0].ids], ["Alfa 1", 2, -400, ["a", "b"]]);
});

test("spojená platba ukáže, co se koupilo", () => {
  const [m] = mergeMoves([mv("a", "rc", "2026-12-08", -495, {name: "Allegro", what: "Sluchátka"}), mv("b", "csv", "2026-12-10", -495, {name: "Allegro"})]);
  assert.equal(m.id, "b"); assert.equal(m.what, "Sluchátka");
  const [n] = mergeMoves([mv("a", "manual", "2026-12-08", -49, {name: "Allegro", note: "Kabel"}), mv("b", "csv", "2026-12-10", -49, {name: "Allegro"})]);
  assert.equal(n.note, "Kabel");
  assert.equal(mergeMoves([mv("a", "manual", "2026-12-08", -49, {name: "Allegro", note: "Kabel"}), mv("b", "csv", "2026-12-10", -49, {name: "Allegro", note: "Moje"})])[0].note, "Moje");
});

// Zálohy z faktury: dvě po půl roce, první se platí dohromady s nedoplatkem (smyšlená faktura)
const energy = {id: "s1", name: "PRE elektřina", category: "energy", amount: 6510, currency: "CZK", period: "half", next_pay: "2026-10-19", remind: true, source_id: "z1",
  advances: [{day: "2027-04-03", amount: 6510}, {day: "2026-10-19", amount: 6510}, {day: "", amount: 5}]};
test("zálohy: přesně podle rozpisu, nic se nedopočítává", () => {
  assert.deepEqual(payDays(energy, "2026-10-02", "2028-01-01").map(p => p.day), ["2026-10-19", "2027-04-03"]);
  assert.deepEqual(payDays({...energy, advances: [], period: "month"}, "2026-10-20", "2027-01-31").map(p => p.day), ["2026-11-19", "2026-12-19", "2027-01-19"]);
  assert.deepEqual(subPayments(energy, "2026-10-01", "2027-05-01"), []); // samy se do výdajů nezapisují
});
test("zálohy: nová faktura nahradí budoucí termíny, proběhlé zůstanou", () => {
  assert.deepEqual(mergePlan(energy.advances, [{day: "2027-03-15", amount: 5000}]).map(p => p.day + ":" + p.amount), ["2026-10-19:6510", "2027-03-15:5000"]);
  assert.equal(mergePlan(energy.advances, []).length, 2);
});
test("připomínka zálohy nezdvojí úkol z faktury a po zaplacení jde na další", () => {
  assert.deepEqual(subTask(energy, "2026-10-02"), {date: "2026-10-19", repeat: "", deadline: "2026-10-19", amount: 6510});
  assert.equal(subTask(energy, "2026-10-02", ["2026-10-14"]).date, "2027-04-03");
  assert.equal(subTask(energy, "2027-04-04"), null);
  assert.equal(subTask({...energy, advances: [], contract_until: "2027-06-30"}, "2026-10-02").amount, undefined); // konec smlouvy jako dřív
});
test("co mě čeká: záloha s nedoplatkem jen jednou", () => {
  const bill = {id: "u1", kind: "pay", title: "Doplatek", date: "2026-10-19", sourceId: "z1", pay: {amount: 7640, currency: "CZK"}};
  assert.deepEqual(ahead([bill], [energy], "2026-10-02", "2026-11-01").map(x => x.src + x.amount), ["task7640"]);
  assert.deepEqual(ahead([{...bill, done: true}], [energy], "2026-10-02", "2026-11-01"), []);
  assert.deepEqual(ahead([], [energy], "2026-10-02", "2026-11-01").map(x => x.src + x.amount), ["sub6510"]);
});
test("energie patří do záloh, elektřina a plyn od jednoho dodavatele jsou dvě platby", () => {
  assert.equal(knownShop("PRE"), "adv"); assert.equal(knownShop("Bytové družstvo Lípa"), "bills"); assert.equal(subCat("energy"), "adv"); assert.equal(subCat("phone"), "bills");
  assert.equal(sameSub({name: "PRE elektřina", logo: "pre.cz"}, {name: "PRE plyn", logo: "pre.cz"}), false);
  assert.equal(sameSub({name: "PRE elektřina", logo: "pre.cz"}, {name: "Elektřina PRE", logo: "pre.cz"}), true);
});

test("nezařazený je jen výdaj, který do Ostatních nedal člověk", () => {
  const m = {name:"Neznámý krám", cat:"other"}, k = shopKey(m.name);
  assert.equal(isUnsorted(m), true);
  assert.equal(isUnsorted(m, {[k]: {c:"other", ai:true}}), true);
  assert.equal(isUnsorted(m, {[k]: {c:"other"}}), false);
  assert.equal(isUnsorted({...m, fix:true}), false);
  assert.equal(isUnsorted({...m, cat:"food"}), false);
});

test("nezařazené: nepočítané, vrácené peníze a výdaje bez kategorie", () => {
  assert.equal(asideOf({name:"Převod", cat:"move", amount:500}), "move");
  assert.equal(asideOf({name:"Zalando", cat:"clothes", amount:800}), "back");
  assert.equal(asideOf({name:"Plat", cat:"i-work", amount:800}), "");
  assert.equal(asideOf({name:"Krám", cat:"other", amount:-8}), "none");
  assert.equal(asideOf({name:"Albert", cat:"food", amount:-8}), "");
});

test("zrušená kategorie Vybavení domu patří do Domácnosti i s limitem", () => {
  assert.deepEqual(["home", "house", "food", "c-00000001"].map(nowCat), ["house", "house", "food", "c-00000001"]);
  assert.deepEqual(nowLimits({home: 500, house: 1000, food: 200}), {house: 1500, food: 200});
  assert.deepEqual(nowLimits({home: 500}), {house: 500});
});

test("smazaná kategorie: pohyby jdou tam, kam je člověk přesunul, i přes víc mazání", () => {
  const cats = [{id:"c-00000001", name:"Pes"}], gone = {fun:"eat", eat:"c-00000001", car:"other", "c-00000002":"food", "i-gift":"income"};
  assert.deepEqual(["fun", "eat", "car", "c-00000002", "c-00000003", "i-gift", "home", "food", "move", ""].map(c => liveCat(c, {cats, gone})),
    ["c-00000001", "c-00000001", "other", "food", "other", "income", "house", "food", "move", ""]);
  assert.equal(liveCat("a", {gone:{a:"b", b:"a"}}), "other"); // poškozená data se nezacyklí
  // Kdo spadl do Ostatních jen smazáním, je nezařazený
  assert.deepEqual(["car", "c-00000003", "i-gift", "fun", "other", "", "food"].map(c => lostCat(c, {cats, gone})), [true, true, true, false, false, false, false]);
});

test("zpráva pro příjemce napoví kategorii, z výpisu zbude jen ta", () => {
  const cats = {"HLIDANI": "kids", "Úhrada faktury 123 ANGLIČTINA": "kids", "Terapie": "health", "obědy září": "kids", "Oběd": "eat", "nájem 11/2026": "bills", "Deskova hra Luna": "fun", "KNIHA": "fun",
    "PLATBA": "", "školení BOZP": "", "Táborská 12": "", "kniha a obědy": "", "": ""};
  for (const [text, cat] of Object.entries(cats)) assert.equal(hintCat(text), cat, text);
  const csv = "Datum;Typ;Název protistrany;Zpráva pro příjemce;Částka\n01.12.2026;Odchozí platba;Jana Nováková;HLIDANI PATEK;-700\n02.12.2026;Příchozí platba;Jana Nováková;hlidani;700\n03.12.2026;Platba kartou;Krám;obedy;-90";
  const {rows} = readStatement(csv);
  assert.deepEqual(rows.map(r => r.hint), ["kids", undefined, undefined]);
  assert.ok(!JSON.stringify(rows).includes("PATEK"));
});

test("limit: blíží se od 80 %, překročený až nad ním, každá zpráva jednou za měsíc", () => {
  const by = {food: 1000, fun: 500, kids: 200, car: 300}, m = "2026-12", out = {food: 800, fun: 501, kids: 200, car: 239};
  assert.deepEqual(limitNews({by}, out, m), {over: ["fun"], near: ["food", "kids"]});
  assert.deepEqual(limitNews({by, near: {food: m, kids: "2026-11"}, told: {fun: m}}, out, m), {over: [], near: ["kids"]});
  // Po překročení se už o blížení nepíše, ani když se pak útrata sníží
  assert.deepEqual(limitNews({by, told: {food: m}}, {food: 900}, m), {over: [], near: []});
});

test("zaplacený úkol: počítá se den zaplacení, s výpisem se spojí i podle termínu", () => {
  const task = {id: "task:t:2027-01-08", src: "task", day: "2026-12-31", due: "2027-01-08", amount: -412.5, cur: "CZK", name: "Výlet", cat: "kids", kid: "k"};
  assert.equal(mergeMoves([task])[0].day, "2026-12-31");
  assert.equal(mergeMoves([task, {id: "b", src: "csv", day: "2027-01-02", amount: -412.5, cur: "CZK", name: "ZS", cat: "other"}]).length, 1);
  // Odškrtnuto až měsíc po platbě: sedí termín
  const late = {...task, day: "2027-02-10"}, m = mergeMoves([late, {id: "b", src: "csv", day: "2027-01-07", amount: -412.5, cur: "CZK", name: "ZS", cat: "other"}]);
  assert.equal(m.length, 1); assert.equal(m[0].day, "2027-01-07"); assert.equal(m[0].cat, "kids");
});
test("mzda ve výpisu patří do Práce", () => {
  for (const s of ["mzda 11/2026", "Výplata mzdy", "výplata za prosinec", "Salary December", "Gehalt 12/2026"]) assert.ok(isSalary(s), s);
  for (const s of ["výplata pojistného plnění", "plat za nájem", "platba za oběd", "výplata dividend", "sociální dávky", "", "výplata důchodu"]) assert.ok(!isSalary(s), s);
});
