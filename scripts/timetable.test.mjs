// Modul Rozvrh: pravidla (lib/timetable.js) a čtení odpovědí školních systémů.
import test from "node:test";
import assert from "node:assert/strict";
import { nextLesson, shareWork, bringGuess, bringOn, busyRows, cleanTable, fillGaps, gridGaps, readCells, readRows, splitDoubles, dayShift, mondayOf, nextSchoolDay, planDay, subjectAbbr, subjectsOf, tableFromDays, ttDay, ttGaps, cleanWork, placeWork, workOn, withGaps, ttHit, ttNow, ttStrip, weekKind, weekNo, ttParts, ttPick } from "../lib/timetable.js";
import { parsePermanent, parseWeek } from "../lib/bakalari.ts";
import { parseTimetable } from "../lib/skolaonline.ts";
import { parseCards } from "../lib/edupage.ts";

const L = (n, s, more = {}) => ({ n, from: { 1: "08:00", 2: "08:55", 3: "10:00" }[n], to: { 1: "08:45", 2: "09:40", 3: "10:45" }[n], s, t: "", c: "", i: "", ...more });

test("týden: ISO číslo, lichý a sudý, i přes konec roku", () => {
  assert.equal(weekNo("2026-12-31"), 53);
  assert.equal(weekNo("2027-01-04"), 1);
  assert.equal(weekKind("2027-01-04"), 1);
  assert.equal(weekKind("2027-01-15"), 2);
  assert.equal(mondayOf("2027-01-10"), "2027-01-04");
});

test("tabulka: nesmysly pryč, čas doplní obvyklé zvonění, lichý a sudý vedle sebe", () => {
  const t = cleanTable([{ n: "1", from: "8:00", to: "8:45" }, { n: "x", from: "1", to: "2" }], [
    { d: 1, n: "1", s: " Matematika " }, { d: 1, n: "1", s: "Druhá na stejném místě" }, { d: 6, n: "1", s: "Sobota" }, { d: 2, n: "2", s: "Hv", w: 1 }, { d: 2, n: "2", s: "Vv", w: 2 }, { d: 3, n: "1", s: "" }]);
  assert.deepEqual(t.hours.map((h) => h.n + h.from), ["108:00", "208:55"]);
  assert.deepEqual(t.lessons.map((l) => [l.d, l.n, l.s, l.w]), [[1, "1", "Matematika", 0], [2, "2", "Hv", 1], [2, "2", "Vv", 2]]);
  assert.deepEqual(planDay(t, "2027-01-05").map((l) => l.s), ["Hv"]);
  assert.deepEqual(planDay(t, "2027-01-12").map((l) => l.s), ["Vv"]);
});

test("den: přednost má škola, odpadlá hodina posune začátek, volno, další školní den", () => {
  const tt = { ...cleanTable([], [{ d: 1, n: "1", s: "M" }, { d: 1, n: "2", s: "Tv" }, { d: 5, n: "1", s: "M" }]), bring: { tv: "úbor", m: "kružítko" },
    days: { "2027-01-04": { l: [L("1", "M", { c: "x" }), L("2", "Tv")] }, "2027-01-08": { l: [], o: "Ředitelské volno" } } };
  const mon = ttDay(tt, "2027-01-04");
  assert.deepEqual([mon.from, mon.to, mon.live], ["08:55", "09:40", true]);
  assert.deepEqual(bringOn(tt, mon), [{ s: "Tv", what: "úbor" }]); // na odpadlou hodinu se nic nenosí
  assert.equal(ttDay(tt, "2027-01-08").off, "Ředitelské volno");
  assert.equal(ttDay(tt, "2027-01-11", "Prázdniny").from, "");
  assert.equal(nextSchoolDay(tt, "2027-01-05"), "2027-01-11");
  assert.equal(nextSchoolDay({ lessons: [], hours: [] }, "2027-01-05"), "");
});

test("změna začátku nebo konce: jen u dnů, které už známe", () => {
  const a = { "2027-01-04": { l: [L("1", "M"), L("2", "Tv")] } }, b = { "2027-01-04": { l: [L("1", "M", { c: "x" }), L("2", "Tv")] } };
  assert.deepEqual(dayShift(a, b, "2027-01-04"), { was: "08:00–09:40", now: "08:55–09:40" });
  assert.equal(dayShift(a, a, "2027-01-04"), null);
  assert.equal(dayShift({}, b, "2027-01-04"), null);
  assert.deepEqual(dayShift(a, { "2027-01-04": { l: [], o: "-" } }, "2027-01-04"), { was: "08:00–09:40", now: "" });
});

test("stálý rozvrh ze skutečných dnů", () => {
  const days = { "2027-01-04": { l: [L("1", "M"), L("2", "Hv")] }, "2027-01-11": { l: [L("1", "M"), L("2", "Vv"), L("3", "Beseda", { c: "c" })] } };
  const t = tableFromDays(days);
  assert.deepEqual(t.lessons.map((l) => [l.n, l.s, l.w]), [["1", "M", 0], ["2", "Hv", 1], ["2", "Vv", 2]]);
  // Prázdninový týden nic nesmaže, jeden stažený týden nechá druhý typ na pokoji
  assert.deepEqual(tableFromDays({}, t).lessons, t.lessons);
  assert.deepEqual(tableFromDays({ "2027-01-18": days["2027-01-04"] }, t).lessons, t.lessons);
});

test("co s sebou: odhad podle předmětu", () => {
  assert.deepEqual(["Tělesná výchova", "TV", "Plavání", "Výtvarná výchova", "Matematika", "Telesná výchova"].map(bringGuess), ["gym", "gym", "swim", "art", "", "gym"]);
  assert.deepEqual(subjectsOf({ lessons: [{ s: "Tv" }, { s: "tv" }, { s: "M" }] }), ["M", "Tv"]);
});

test("dvouhodinovka: jedna dlouhá hodina ze školy se rozdělí podle zvonění", () => {
  const tv = { ...L("1", "TV"), to: "09:40" };
  const d = splitDoubles({ "2027-01-04": { l: [tv, L("3", "M")] }, "2027-01-05": { l: [L("1", "Čj"), L("2", "M")] } });
  assert.deepEqual(d["2027-01-04"].l.map((l) => [l.n, l.from, l.to, l.s]), [["1", "08:00", "08:45", "TV"], ["2", "08:55", "09:40", "TV"], ["3", "10:00", "10:45", "M"]]);
  // První hodinu známe jen jako dvouhodinovku: délka se vezme podle druhé
  assert.deepEqual(splitDoubles({ "2027-01-04": { l: [tv] }, "2027-01-05": { l: [L("2", "M")] } })["2027-01-04"].l.map((l) => l.n + l.to), ["108:45", "209:40"]);
  assert.deepEqual(splitDoubles({ "2027-01-04": { l: [tv] } })["2027-01-04"].l, [tv]);
  assert.deepEqual(splitDoubles({ "2027-01-04": { l: [], o: "Volno" } })["2027-01-04"], { l: [], o: "Volno" });
});

test("fotka: široké políčko a skupiny", () => {
  const c = (n, to, s) => ({ d: 1, n, to, s, t: "", w: 0 });
  const out = (l) => cleanTable([], readCells(l)).lessons.map((x) => [x.n, x.s]);
  assert.deepEqual(out([c("1", "2", "TV"), c("1", "2", "TV"), c("3", "3", "M")]), [["1", "TV"], ["2", "TV"], ["3", "M"]]);
  assert.deepEqual(out([c("3", "4", "Informatika"), c("3", "3", "Pracovní činnosti"), c("4", "4", "Pracovní činnosti")]), [["3", "Informatika / Pracovní činnosti"], ["4", "Informatika / Pracovní činnosti"]]);
  assert.deepEqual(out([c("5", "", "M"), c("6", "2", "Čj")]), [["5", "M"], ["6", "Čj"]]);
});

test("fotka: řádky od AI", () => {
  const t = cleanTable([], readCells(readRows(["1|1|2|Tv|Tělesná výchova|Novák|0", "2|0|0|HV|Hudební výchova||1", "3|2|2||Matematika", "nesmysl", ""])));
  assert.deepEqual(t.lessons.map((l) => [l.d, l.n, l.s, l.t, l.w]), [[1, "1", "Tělesná výchova", "Novák", 0], [1, "2", "Tělesná výchova", "Novák", 0], [2, "0", "Hudební výchova", "", 1], [3, "2", "Matematika", "", 0]]);
});

test("čáry tabulky: dvouhodinovka zapsaná jen do jedné hodiny se doplní", () => {
  // Tabulka 4 hodiny × 5 dní po 40 px; Po 1–2 spojené, i když přes hranici vede písmo; Čt 3–4 jen v horní půlce
  const w = 220, h = 260, px = new Uint8ClampedArray(w * h * 4).fill(255), dot = (x, y) => px.fill(120, (y * w + x) * 4, (y * w + x) * 4 + 3);
  for (let r = 0; r < 7; r++) for (let x = 10; x <= 210; x++) dot(x, 10 + r * 40);
  for (let c = 0; c < 6; c++) for (let y = 10; y <= 250; y++) if (!(c === 2 && y > 50 && y < 90) && !(c === 4 && y > 170 && y < 190)) dot(10 + c * 40, y);
  for (const y of [55, 65, 75]) for (let k = 0; k < 6; k++) dot(90, y + k);
  // Písmo v políčkách: Po TV přes 1–2, M ve 3; Út 1–3; St 2; Čt IT/PČ ve 3–4; Pá 1
  const ink = (d, c) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) if ((x + y) % 3) px.fill(0, ((d * 40 + 25 + y) * w + 65 + c * 40 + x) * 4, ((d * 40 + 25 + y) * w + 65 + c * 40 + x) * 4 + 3); };
  for (const [d, c] of [[1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2], [3, 1], [4, 2], [4, 3], [5, 0]]) ink(d, c);
  const grid = gridGaps(px, w, h);
  assert.deepEqual(grid, { cols: 4, gaps: [[1, 0, 1], [4, 2, 0]], ink: ["1110", "1110", "0100", "0011", "1000"] });
  assert.equal(gridGaps(new Uint8ClampedArray(w * h * 4).fill(255), w, h), null);
  const rest = (z) => [[2, 1], [2, 2], [2, 3], [3, 2], [5, 1]].map(([d, n]) => `${d}|${n + z}|${n + z}||X`);
  const out = (rows, z = 0) => cleanTable([], readCells(fillGaps(readRows([...rows, ...rest(z)]), grid))).lessons.filter((l) => l.s !== "X").map((l) => l.d + l.n + l.s);
  assert.deepEqual(out(["1|1|1||TV (skupina 1)", "1|1|1||TV (skupina 2)", "1|2|2||", "1|3|3||M"]), ["11TV", "12TV", "13M"]);
  assert.deepEqual(out(["1|2|2||TV", "1|3|3||M"]), ["11TV", "12TV", "13M"]);
  assert.deepEqual(out(["1|0|0||TV", "1|2|2||M"], -1), ["10TV", "11TV", "12M"]);
  assert.deepEqual(out(["4|3|3||IT", "4|3|3||PČ", "4|4|4||PČ"]), ["43IT / PČ", "44IT / PČ"]);
  assert.deepEqual(out(["4|3|3||IT", "4|4|4||PČ"]), ["43IT", "44PČ"]);
  // AI přečetla něco úplně jiného: nic se nedoplňuje
  assert.deepEqual(cleanTable([], fillGaps(readRows(["1|1|1||TV", "3|4|4||Y", "5|3|3||Y", "5|4|4||Y"]), grid)).lessons.length, 4);
});

test("snímek obrazovky: dlouhé prázdné pruhy se zkrátí, obsah zůstane", () => {
  const w = 4, h = 100, px = new Uint8ClampedArray(w * h * 4).fill(255);
  for (const y of [50, 51]) px[y * w * 4] = 0;
  assert.deepEqual(busyRows(px, w, h, 10), [{ y: 0, h: 10 }, { y: 50, h: 12 }]);
});

const BK = {
  Hours: [{ Id: 3, Caption: "1", BeginTime: "8:00", EndTime: "8:45" }, { Id: 4, Caption: "2", BeginTime: "8:55", EndTime: "9:40" }],
  Subjects: [{ Id: "S1 ", Abbrev: "M", Name: "Matematika" }, { Id: "S2", Abbrev: "Tv", Name: "Tělesná výchova" }], Rooms: [{ Id: "R1", Abbrev: "12" }], Teachers: [{ Id: "T1", Name: "Jan Novák" }],
  Cycles: [{ Id: "L", Abbrev: "L", Name: "Lichý" }, { Id: "S", Abbrev: "S", Name: "Sudý" }],
};
test("Bakaláři: skutečný týden a stálý rozvrh", () => {
  const w = parseWeek({ ...BK, Days: [
    { Date: "2027-01-04T00:00:00+01:00", DayOfWeek: 1, DayType: "WorkDay", Atoms: [{ HourId: 3, SubjectId: "S1", TeacherId: "T1", RoomId: "R1", CycleIds: [], Change: { ChangeSubject: null, ChangeType: "RoomChanged", Description: "Změna místnosti", TypeName: null } },
      { HourId: 4, SubjectId: null, Change: { ChangeSubject: null, ChangeType: "Canceled", Description: "Odpadá Tv", TypeName: null } }] },
    { Date: "2027-01-05T00:00:00+01:00", DayOfWeek: 2, DayType: "Holiday", DayDescription: "Prázdniny", Atoms: [] },
    { Date: "2027-01-06T00:00:00+01:00", DayOfWeek: 3, DayType: "WorkDay", Atoms: [] }] });
  assert.deepEqual(w["2027-01-04"].l.map((l) => [l.n, l.from, l.s, l.c]), [["1", "08:00", "Matematika", ""], ["2", "08:55", "Odpadá Tv", "x"]]);
  assert.equal(w["2027-01-05"].o, "Prázdniny");
  assert.equal(w["2027-01-06"], undefined);
  const p = parsePermanent({ ...BK, Days: [{ DayOfWeek: 1, Atoms: [{ HourId: 3, SubjectId: "S1", CycleIds: ["L", "S"] }, { HourId: 4, SubjectId: "S2", CycleIds: ["S"] }] }] });
  assert.deepEqual(cleanTable(p.hours, p.lessons).lessons.map((l) => [l.d, l.n, l.s, l.w]), [[1, "1", "Matematika", 0], [1, "2", "Tělesná výchova", 2]]);
});

test("Škola OnLine a EduPage: neznámé položky nic nerozbijí", () => {
  const so = parseTimetable([{ date: "2027-01-04T00:00:00", schedules: [{ beginTime: "2027-01-04T08:00:00", endTime: "2027-01-04T08:45:00", subject: { name: "Matematika" }, detailHours: [{ name: "1" }] }, {}] }]);
  assert.deepEqual(so["2027-01-04"].l.map((l) => [l.n, l.from, l.to, l.s]), [["1", "08:00", "08:45", "Matematika"]]);
  const book = { students: [], subjects: { 7: "Matematika" }, shorts: { 7: "Ma" }, teachers: {} };
  const ep = parseCards([{ type: "card", date: "2027-01-04", uniperiod: "1", starttime: "08:00", endtime: "08:45", subjectid: 7, classroomids: ["2"] }, { type: "event", name: "Bez času", date: "2027-01-04" }, { type: "card", date: "2027-01-04", starttime: "08:55", endtime: "09:40", uniperiod: "2", subjectid: 7, removed: true }], book);
  assert.deepEqual(ep["2027-01-04"].l.map((l) => [l.n, l.s, l.c]), [["1", "Matematika", ""], ["2", "Matematika", "x"]]);
});

test("teď: před školou, hodina, přestávka, dvouhodinovka vcelku, po škole, volno", () => {
  const day = { lessons: [L("1", "M"), L("2", "Tv", { to: "10:00" }), L("3", "Tv")] };
  assert.equal(ttNow(day, "07:30").k, "before");
  assert.deepEqual([ttNow(day, "08:10").cur.s, ttNow(day, "08:10").call, ttNow(day, "08:10").next.s], ["M", "08:45", "Tv"]);
  assert.deepEqual([ttNow(day, "08:45").k, ttNow(day, "08:45").next.from], ["break", "08:55"]);
  assert.equal(ttNow(day, "09:00").call, "10:45");
  assert.equal(ttNow(day, "10:45").k, "after");
  assert.equal(ttNow({ lessons: [L("1", "M", { c: "x" })] }, "08:10").k, "free");
});

test("o co přijde: jen skutečně zasažené hodiny, odpadlé ne", () => {
  const day = { lessons: [L("1", "M"), L("2", "Čj"), L("3", "Aj")] }, s = (x) => x.hit.map((l) => l.s);
  assert.deepEqual(s(ttHit(day, "08:45", "09:30")), ["Čj"]);
  assert.deepEqual(s(ttHit(day, "08:30", "10:00")), ["M", "Čj"]);
  assert.deepEqual(s(ttHit(day, "08:30", "10:15")), ["M", "Čj", "Aj"]);
  assert.deepEqual(s(ttHit(day, "14:00", "15:00")), []);
  assert.deepEqual(s(ttHit(day, "", "")), ["M", "Čj", "Aj"]);
  assert.deepEqual(s(ttHit({ lessons: [L("1", "M", { c: "x" }), L("2", "Čj")] }, "08:00", "09:00")), ["Čj"]);
});

test("zkratky předmětů do čtverečků", () => {
  assert.deepEqual(["Český jazyk", "Matematika", "Tělesná výchova", "Španělština / Němčina", "Zeměpis", "D", "Informatika", "Pracovní činnosti", "Slovenský jazyk a literatúra", "Physical Education", "Музыка"].map(subjectAbbr),
    ["ČJ", "M", "TV", "ŠJ/NJ", "Z", "D", "Inf", "PČ", "SJ", "PE", "Музыка"]);
});

test("proužek: poloha času v hodině, v přestávce i mimo školu, souběžné hodiny v jednom čtverečku", () => {
  const st = ttStrip([L("1", "M"), L("1", "Aj"), L("2", "Čj"), L("3", "Tv")]);
  assert.deepEqual(st.cells.map((c) => [c.s, c.x]), [["M / Aj", 0], ["Čj", 13], ["Tv", 26]]);
  assert.equal(st.total, 38);
  assert.deepEqual(["07:00", "08:00", "08:15", "08:50", "09:40", "15:00"].map((x) => st.at(x)), [0, 0, 4, 12.5, 25, 38]);
  assert.equal(ttStrip([L("1", "M"), { ...L("2", "D"), from: "09:30", to: "10:15" }]).cells[1].x, 24);
});

test("zkratky podle školy: z fotky, z Bakalářů i EduPage, skupiny vedle sebe, bez zkratky se odvodí", () => {
  const t = cleanTable([], readCells(readRows(["1|1|1|Čj|Český jazyk||0", "1|2|2|Šj (skupina 1)|Španělština||0", "1|2|2|Nj|Němčina||0", "1|3|3||Matematika||0"])));
  assert.deepEqual(t.lessons.map((l) => [l.s, l.a]), [["Český jazyk", "Čj"], ["Španělština / Němčina", "Šj/Nj"], ["Matematika", undefined]]);
  assert.deepEqual(ttStrip(planDay(t, "2027-01-04")).cells.map((c) => c.a), ["Čj", "Šj/Nj", "M"]);
  const days = parseCards([{ type: "card", date: "2027-01-04", uniperiod: "1", starttime: "08:00", endtime: "08:45", subjectid: 7 }], { students: [], subjects: { 7: "Matematika" }, shorts: { 7: "Mat." }, teachers: {} });
  assert.equal(days["2027-01-04"].l[0].a, "Mat.");
  assert.equal(tableFromDays(days).lessons[0].a, "Mat.");
});

test("volné hodiny: jen mezi vyučováním, podle zvonění i podle vynechaného čísla", () => {
  const H = [["1", "08:00", "08:45"], ["2", "08:55", "09:40"], ["3", "10:00", "10:45"], ["4", "10:55", "11:40"], ["5", "11:50", "12:35"]].map(([n, from, to]) => ({ n, from, to }));
  const l = (...ns) => ns.map((n) => ({ ...H.find((h) => h.n === n), s: "M", a: "M" })), short = (x) => x.map((g) => [g.n, g.from, g.to, g.q]);
  assert.deepEqual(short(ttGaps(l("2", "4"), H)), [["3", "10:00", "10:45", false]]);
  assert.deepEqual(ttGaps(l("1", "2", "3"), H), []);
  assert.deepEqual(ttGaps([], H), []);
  assert.deepEqual(short(ttGaps(l("1", "4"), H)).map((x) => x[0]), ["2", "3"]);
  // Zvonění volné hodiny neznáme: políčko je, časy se neukazují
  assert.deepEqual(short(ttGaps(l("2", "4"), l("2", "4"))), [["3", "09:40", "10:55", true]]);
  // Dvouhodinovka vcelku ani souběžné skupiny volno nedělají
  assert.deepEqual(ttGaps([{ n: "1", from: "08:00", to: "09:40", s: "Tv" }, ...l("3")], H), []);
  assert.deepEqual(ttStrip(withGaps(l("2", "4", "5"), H)).cells.map((c) => [c.a, c.g]), [["M", false], ["", true], ["M", false], ["M", false]]);
});

test("dva předměty v hodině: výběr jednoho, změna zpět a uložení", () => {
  const both = { s: "ESP / OK", a: "ESP/OK", t: "" }, one = ttPick(both, "OK");
  assert.deepEqual(one, { s: "OK", a: "OK", t: "", o: "ESP / OK", oa: "ESP/OK" });
  assert.deepEqual(ttPick(one, ""), both);
  assert.equal(ttPick(one, "ESP").s, "ESP");
  assert.deepEqual(ttParts("Matematika"), []);
  const [l] = cleanTable([], [{ d: 4, n: "4", w: 0, ...one }]).lessons;
  assert.equal(l.s, "OK"); assert.equal(l.o, "ESP / OK");
  // Ručně přepsaný předmět už k dvojici nepatří
  assert.equal(cleanTable([], [{ d: 4, n: "4", ...one, s: "Hudba" }]).lessons[0].o, undefined);
});

test("písemky a domácí úkoly: úklid, den a hodina, ke které patří", () => {
  const w = (o) => ({ id: "a", k: "hw", d: "2027-01-05", s: "Matematika", x: "str. 12", ...o });
  assert.deepEqual(cleanWork([w({ k: "test", n: "03" }), w({ x: "nové" }), w({ id: "b", d: "2027-13-01" }), w({ id: "c", d: "2026-01-01" }), w({ id: "d", s: "", x: "" })], "2027-01-04"),
    [w({ x: "nové" })]);
  const lessons = [{ n: "1", s: "Matematika", a: "M" }, { n: "2", s: "Český jazyk", a: "Čj", c: "x" }, { n: "3", s: "Matematika", a: "M" }];
  const { at, rest } = placeWork([w({}), w({ id: "2", n: "3" }), w({ id: "3", s: "", a: "m" }), w({ id: "4", s: "Český jazyk" }), w({ id: "5", s: "", n: "1" })], lessons);
  assert.deepEqual(at.map((l) => l.map((y) => y.id)), [["a", "3", "5"], [], ["2"]]);
  assert.deepEqual(rest.map((y) => y.id), ["4"]);
  assert.deepEqual(workOn({ work: [w({})], notes: [w({ id: "n" }), w({ id: "z", d: "2027-01-06" })] }, "2027-01-05").map((y) => [y.id, !!y.hand]), [["a", false], ["n", true]]);
});

test("písemky ze zprávy: předmět, dítě, nejbližší hodina a duplicity", () => {
  const tt = (s2, notes = []) => ({ hours: [], notes, lessons: [{ d: 1, n: "1", w: 0, s: "Matematika", a: "M" }, { d: 3, n: "2", w: 0, ...s2 }] });
  const free = () => "", kuba = { id: "k", tt: tt({ s: "Fyzika", a: "F" }), freeOn: free }, ema = { id: "e", tt: tt({ s: "Anglický jazyk", a: "Aj" }), freeOn: free };
  let i = 0; const id = () => "n" + ++i, w = (o) => ({ kid: "", k: "test", d: "", s: "", x: "", ...o }), today = "2027-01-04"; // pondělí
  assert.equal(nextLesson(kuba.tt, "m", "2027-01-05", free), "2027-01-11");
  // Fyziku má jen Kuba, den se vezme z jeho rozvrhu; předmět se uloží jako v rozvrhu
  let r = shareWork([w({ s: "F", x: "síly" })], [kuba, ema], today, id);
  assert.deepEqual([r.n, r.kid, r.day, r.put[0].id, r.put[0].notes[0].s], [1, "k", "2027-01-06", "k", "Fyzika"]);
  // Matematiku mají oba: zeptat se. Známé dítě se zapíše, neznámý předmět bez dne ne.
  r = shareWork([w({ s: "Matematika" }), w({ kid: "e", s: "Matematika", d: "2027-01-11" }), w({ kid: "e", x: "strana 5" })], [kuba, ema], today, id);
  assert.deepEqual([r.n, r.kid, r.ask.length, r.ask[1].kid], [1, "e", 2, "e"]);
  // Totéž podruhé: nic se nezdvojí, jen se doplní text
  const had = { ...kuba, tt: tt({ s: "Fyzika", a: "F" }, [{ id: "a", k: "test", d: "2027-01-06", s: "Fyzika", a: "F", n: "", x: "síly" }]) };
  r = shareWork([w({ s: "Fyzika", x: "síly" })], [had], today, id);
  assert.deepEqual([r.n, r.put.length, r.ask.length], [1, 0, 0]);
  r = shareWork([w({ s: "Fyzika", x: "tlak" })], [had], today, id);
  assert.deepEqual(r.put[0].notes.map((y) => y.x), ["síly; tlak"]);
});
