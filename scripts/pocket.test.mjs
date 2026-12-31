import test from "node:test";
import assert from "node:assert/strict";
import { pocketSpan, accrued, addDays, newPayFrom, addMonths, afterYear, balance, bankPosts, canDelete, dueDays, forecast, goalDay, goalPath, interestSum, jobSum, kidView, openJobs, withBonus, isPayday, nextOpenPay, nextPayday, openVaults, openDays, payParts, r2, readAmount, roundCur, stashSum, toStash, vaultRate } from "../lib/pocket.js";

// 4. 1. 2027 je pondělí
const A = {amount: 100, period: "week", pay_day: 5, to_bank: 50, rate: 1, rate_period: "week", cap: null, pay_from: "2027-01-04", int_to: "2027-01-04", bank_on: true};
const inn = (day, amount) => ({id: "i" + day, kind: "in", day, amount});
const apply = (moves, add) => [...moves, ...add.map((x, k) => ({id: "x" + k + x.key, ...x}))];

test("dny výplaty a nevyplacené kapesné", () => {
  assert.deepEqual(dueDays(A, [], "2027-01-15"), ["2027-01-08", "2027-01-15"]);
  assert.deepEqual(dueDays(A, [{key: "pay:2027-01-08", amount: 0}], "2027-01-15"), ["2027-01-15"]);
  assert.equal(nextPayday(A, "2027-01-08"), "2027-01-15");
  const m = {...A, period: "month", pay_day: 31};
  assert.ok(isPayday(m, "2027-02-28") && isPayday(m, "2027-01-31") && !isPayday(m, "2027-01-30"));
  assert.deepEqual(dueDays({...A, amount: 0}, [], "2027-01-15"), []);
});
test("týdenní úrok se připíše v pondělí a úročí se dál", () => {
  const moves = [inn("2027-01-04", 1000)], p = bankPosts(A, moves, "2027-01-18");
  assert.deepEqual(p.add.map(x => [x.day, x.amount]), [["2027-01-11", 10], ["2027-01-18", 10.1]]);
  assert.equal(p.int_to, "2027-01-18");
});
test("připisování po kouskách dá totéž jako najednou a nic dvakrát", () => {
  let moves = [inn("2027-01-04", 333.33), inn("2027-01-13", 77)], a = {...A};
  const once = bankPosts(a, moves, "2027-03-20");
  let step = moves;
  for (const day of ["2027-01-05", "2027-01-11", "2027-01-12", "2027-02-02", "2027-02-02", "2027-03-20"]){ const p = bankPosts(a, step.filter(m => m.day <= day), day); step = apply(step, p.add); a = {...a, int_to: p.int_to}; }
  assert.equal(balance(step), balance(apply(moves, once.add)));
  assert.equal(new Set(step.filter(m => m.key).map(m => m.key)).size, step.filter(m => m.key).length);
});
test("vklad těsně před úrokem vydělá jen za ty dny", () => {
  assert.equal(bankPosts(A, [inn("2027-01-10", 700)], "2027-01-11").add[0].amount, 1);
});
test("strop úročení, měsíční úrok a vypnutá banka", () => {
  assert.equal(bankPosts({...A, cap: 500}, [inn("2027-01-04", 1000)], "2027-01-11").add[0].amount, 5);
  const m = {...A, rate_period: "month", rate: 2, int_to: "2027-01-01"};
  assert.deepEqual(bankPosts(m, [inn("2027-01-01", 1000)], "2027-02-01").add.map(x => [x.day, x.amount]), [["2027-02-01", 20]]);
  assert.deepEqual(bankPosts({...A, bank_on: false}, [inn("2027-01-04", 1000)], "2027-02-01").add, []);
});
test("trezor se vrátí s úrokem jen jednou", () => {
  const moves = [inn("2027-01-04", 1000), {id: "v", kind: "lock", day: "2027-01-04", amount: -400, rate: 10, until: "2027-02-04"}];
  assert.equal(openVaults(moves)[0].back, 440);
  const p = bankPosts(A, moves, "2027-02-10"), back = p.add.find(x => x.kind === "unlock");
  assert.deepEqual([back.amount, back.extra, back.day, back.key], [440, 40, "2027-02-04", "vault:v"]);
  const after = apply(moves, p.add);
  assert.equal(openVaults(after).length, 0);
  assert.equal(bankPosts({...A, int_to: p.int_to}, after, "2027-02-10").add.length, 0);
  assert.ok(interestSum(after) > 40);
});
test("předpověď sedí s tím, co banka opravdu připíše", () => {
  const moves = [inn("2027-01-04", 500), {id: "v", kind: "lock", day: "2027-01-04", amount: -200, rate: 5, until: "2027-02-04"}], today = "2027-01-06";
  const real = balance(apply(moves, bankPosts(A, moves, "2027-06-07").add));
  const f = forecast(A, moves, today, 152).at(-1);
  assert.equal(f.day, "2027-06-07"); assert.equal(f.bal, real); assert.equal(r2(f.put + f.int), f.bal); assert.equal(f.put, 500);
});
test("cíl: s úroky dřív než bez nich, nedosažitelný je prázdný", () => {
  const moves = [inn("2027-01-04", 300)], o = {deposit: 50};
  const w = goalDay(A, moves, "2027-01-04", 1500, o), n = goalDay(A, moves, "2027-01-04", 1500, {...o, interest: false});
  assert.equal(n, "2027-06-18"); // 24. vklad
  assert.ok(w && w < n, w);
  assert.equal(goalDay({...A, rate: 0}, moves, "2027-01-04", 1500), "");
  assert.equal(goalDay(A, moves, "2027-01-04", 200), "2027-01-04");
});
test("graf cíle končí v den, kdy dítě našetří, a sčítá banku i trezor", () => {
  const moves = [inn("2027-01-04", 300), {kind: "in", day: "2027-01-04", amount: 0, stash: 100}], o = {deposit: 50, toStash: 20, stash: 100}, td = "2027-01-04";
  const w = goalDay(A, moves, td, 1500, o), g = goalPath(A, moves, td, w, o), end = g.at(-1), weeks = g.length / 7 | 0;
  assert.deepEqual(g[0], {day: td, put: 400, int: 0});
  assert.equal(end.day, w); assert.ok(end.put + end.int >= 1500 && end.int > 0); assert.ok(g.at(-2).put + g.at(-2).int < 1500);
  assert.ok(Math.abs(end.put - 400 - 70 * weeks) <= 70, end.put + "");
  // Zamčené peníze se přičtou, až se odemknou
  const lock = [...moves, {id: "l", kind: "lock", day: td, amount: -200, rate: 10, until: "2027-02-04"}], l = goalPath(A, lock, td, "2027-02-04", o);
  assert.equal(l[0].put, 200); assert.ok(l.at(-1).put - l.at(-2).put >= 200 && l.at(-1).int - l.at(-2).int >= 20);
});
test("nápověda pro rodiče a částky", () => {
  // 50 Kč týdně: 52 vkladů = 2600 + úroky; jednou za měsíc 12 vkladů
  const W = {currency: "CZK", period: "week", pay_day: 5, rate: 3, rate_period: "week", cap: null};
  const ideal = 50 * (1.03 ** 52 - 1) / 0.03, got = afterYear(W, 50, "2026-12-29");
  assert.ok(Number.isInteger(got) && Math.abs(got - ideal) < 100, got + " / " + ideal);
  assert.equal(afterYear({...W, rate: 0}, 50, "2026-12-29"), 2600);
  assert.equal(afterYear({...W, rate: 0, period: "month", pay_day: 1}, 200, "2026-12-29"), 2400);
  assert.ok(vaultRate(A, 3) > 13.8);
  assert.equal(addMonths("2027-01-31", 1), "2027-02-28");
  assert.deepEqual(["1 250,50", "1250.5", "1,250", "1.250", "12,5", "٥٠", "0.5"].map(readAmount), [1250.5, 1250.5, 1250, 1250, 12.5, 50, .5]);
  for (const s of ["", "-5", "abc", "1e3"]) assert.ok(Number.isNaN(readAmount(s)), s);
});
test("smazat jde jen pohyb, ze kterého ještě nebyl úrok", () => {
  const m = inn("2027-01-12", 100), old = inn("2027-01-05", 100), a = {...A, int_to: "2027-01-11"};
  assert.ok(canDelete(a, [m], m)); assert.ok(!canDelete(a, [old, m], old));
  assert.ok(!canDelete(a, [m, {kind: "out", day: "2027-01-13", amount: -50}], m));
});
test("změna úroku a dne výplaty nikoho neošidí", () => {
  assert.equal(r2(accrued(A, [inn("2027-01-04", 700)], "2027-01-07")), 3);
  assert.equal(accrued({...A, bank_on: false}, [inn("2027-01-04", 700)], "2027-01-07"), 0);
  assert.equal(newPayFrom(A, [{key: "pay:2027-01-08", amount: 0}], "2027-01-10"), "2027-01-10");
  assert.equal(newPayFrom(A, [{key: "pay:2027-01-08", amount: 0}], "2027-01-16"), "2027-01-09");
});

test("na ruku, do trezoru a do banky naráz", () => {
  const K = {...A, currency: "CZK", amount: 100, to_bank: 30, to_stash: 20};
  assert.deepEqual(payParts(K), {hand: 50, stash: 20, bank: 30});
  assert.deepEqual(payParts({...K, bank_on: false}), {hand: 80, stash: 20, bank: 0});
  assert.deepEqual(payParts({...K, amount: 40}), {hand: 0, stash: 10, bank: 30});
  assert.deepEqual(payParts({amount: "50.00", bank_on: true, to_bank: "50.00"}), {hand: 0, stash: 0, bank: 50});
  // Trezor nic nevydělá, banka ano
  const pay = {id: "1", kind: "pay", day: "2027-01-04", amount: 1000, stash: 500, key: "pay:2027-01-01"};
  assert.equal(bankPosts(K, [pay], "2027-01-11").add[0].amount, 10);
  assert.equal(stashSum([pay]), 500);
  // Přesun celkem nic nezmění a trezor nejde smazáním dostat pod nulu
  const move = {id: "2", kind: "move", day: "2027-01-05", amount: 500, stash: -500};
  assert.equal(balance([pay, move]) + stashSum([pay, move]), 1500);
  assert.equal(canDelete(K, [pay, move], pay), false); assert.equal(canDelete(K, [pay, move], move), true);
  // Vklad do trezoru jde smazat i po připsání úroku, vklad do banky ne
  const late = {...K, int_to: "2027-01-11"};
  assert.equal(canDelete(late, [{id: "3", kind: "in", day: "2027-01-05", amount: 0, stash: 50}], {kind: "in", day: "2027-01-05", amount: 0, stash: 50}), true);
  assert.equal(canDelete(late, [{kind: "in", day: "2027-01-05", amount: 50}], {kind: "in", day: "2027-01-05", amount: 50}), false);
  // Cíl počítá trezor i banku: 60 v trezoru, po 20 + 30 týdně
  assert.equal(goalDay({...K, rate: 0}, [{kind: "in", day: "2027-01-04", amount: 0, stash: 60}], "2027-01-04", 160, {deposit: 30, toStash: 20, stash: 60}), "2027-01-15");
});

test("starý trezor (banka bez úroku) se jednou převede", () => {
  const a = {bank_on: true, rate: 0, to_bank: 50, to_stash: 0, amount: 50}, m = [{id: "1", kind: "in", day: "2026-12-29", amount: 584}];
  const g = toStash(a, m, "2026-12-30"), after = {...a, ...g.set}, list = [...m, ...g.add];
  assert.equal(balance(list), 0); assert.equal(stashSum(list), 584);
  assert.deepEqual(payParts(after), {hand: 0, stash: 50, bank: 0});
  assert.equal(toStash(after, list, "2026-12-31"), null); assert.equal(toStash({...a, rate: 1}, m, "2026-12-30"), null);
  assert.equal(toStash({bank_on: true, rate: 0}, m, "2026-12-30"), null);
  assert.equal(canDelete(after, list, g.add[0]), false);
});

test("koruny jen celé, haléře se přenášejí do dalšího úroku", () => {
  assert.equal(roundCur(10.49, "CZK"), 10); assert.equal(roundCur(10.5, "CZK"), 11); assert.equal(roundCur(10.495, "CZK"), 11);
  assert.equal(roundCur(10.49, "EUR"), 10.49);
  const K = {...A, currency: "CZK", amount: 0, to_bank: 0};
  // 40 Kč při 1 % týdně = 40 haléřů: první týden nic, druhý (80 haléřů) koruna
  const m = [{id: "1", kind: "in", day: "2027-01-04", amount: 40}];
  assert.deepEqual(bankPosts(K, m, "2027-01-11"), {add: [], int_to: "2027-01-04"});
  const two = bankPosts(K, m, "2027-01-18");
  assert.equal(two.add[0].amount, 1); assert.equal(two.add[0].extra, -0.2); assert.equal(two.int_to, "2027-01-18");
  // Připisování po týdnech dá totéž jako najednou a zůstatek je vždy celý
  let list = [{id: "1", kind: "in", day: "2027-01-04", amount: 137}], acc = {...K};
  for (let d = "2027-01-05"; d <= "2027-06-30"; d = addDays(d, 1)){ const p = bankPosts(acc, list, d); list = [...list, ...p.add]; acc = {...acc, int_to: p.int_to}; assert.ok(Number.isInteger(balance(list)), d); }
  const once = bankPosts(K, [{id: "1", kind: "in", day: "2027-01-04", amount: 137}], "2027-06-30").add;
  assert.deepEqual(list.slice(1), once);
  // Výhled ukazuje totéž, co banka opravdu připíše (25 týdnů, 1 % složeně z 137)
  assert.equal(forecast(K, [{id: "1", kind: "in", day: "2027-01-04", amount: 137}], "2027-01-04", 177).at(-1).bal, balance(list));
  assert.ok(Math.abs(balance(list) - 137 * 1.01 ** 25) < 3, String(balance(list)));
  // Trezor i staré haléře vyjdou na celé koruny
  assert.equal(openVaults([{id: "v", kind: "lock", amount: -101, rate: 20.5, until: "2027-04-01"}], "CZK")[0].back, 122);
  assert.equal(balance([{kind: "in", day: "2027-01-04", amount: 100.45}, ...bankPosts(K, [{id: "1", kind: "in", day: "2027-01-04", amount: 100.45}], "2027-01-11").add]) % 1, 0);
});

test("výplata jedním ťuknutím: prošlé, jinak nejbližší, a ne dvakrát hned po sobě", () => {
  const K = {...A, amount: 50, period: "week", pay_day: 5, pay_from: "2027-01-01"}, paid = (key, day) => ({kind: "pay", key: "pay:" + key, day});
  assert.deepEqual(openDays(K, [], "2027-01-09"), ["2027-01-01", "2027-01-08"]);
  const one = [paid("2027-01-01", "2027-01-02")];
  assert.deepEqual(openDays(K, one, "2027-01-02"), []); assert.deepEqual(openDays(K, one, "2027-01-03"), []);
  assert.deepEqual(openDays(K, one, "2027-01-04"), ["2027-01-08"]);
  const early = [...one, paid("2027-01-08", "2027-01-05")];
  assert.deepEqual(openDays(K, early, "2027-01-07"), []); assert.deepEqual(openDays(K, early, "2027-01-08"), []);
  assert.deepEqual(openDays({...K, amount: 0}, [], "2027-01-09"), []);
  assert.equal(nextOpenPay(K, early, "2027-01-06"), "2027-01-15"); assert.equal(nextOpenPay(K, one, "2027-01-06"), "2027-01-08");
  // Kapesné vyplacené předem se ve výhledu nepočítá podruhé
  assert.equal(forecast({...K, rate: 0, int_to: "2027-01-06"}, early.map(m => ({...m, amount: 50})), "2027-01-06", 10, {deposit: 50}).at(-1).bal, 150);
  assert.equal(newPayFrom(K, early, "2027-01-06"), "2027-01-09");
});

test("práce za odměnu: čekají, zaplatí je výplata, po jejím smazání zase čekají", () => {
  const j = (id, extra, day = "2027-01-05") => ({id, kind: "job", day, amount: 0, cash: 0, extra, note: "Nádobí"});
  const jobs = [j("b", 20, "2027-01-06"), j("a", 30)];
  assert.deepEqual(openJobs(jobs).map(m => m.id), ["a", "b"]);
  assert.equal(jobSum(openJobs(jobs)), 50);
  assert.equal(balance(jobs), 0); assert.equal(interestSum(jobs), 0); assert.equal(stashSum(jobs), 0);
  assert.deepEqual(openJobs([...jobs, {kind: "pay", day: "2027-01-08", jobs: ["a"]}]).map(m => m.id), ["b"]);
  assert.deepEqual(withBonus({hand: 20, stash: 0, bank: 80}, 50), {hand: 20, stash: 0, bank: 130});
  assert.deepEqual(withBonus({hand: 0, stash: 0, bank: 0}, 50), {hand: 50, stash: 0, bank: 0});
  assert.equal(canDelete({...A, currency: "CZK"}, [], {kind: "reward", day: "2027-01-08", amount: 0, stash: 0, cash: 20}), true);
  assert.equal(canDelete(A, [], j("a", 30)), false);
  // Odměny vyplacené bokem neblokují nejbližší kapesné
  assert.deepEqual(openDays({...A, pay_from: "2027-01-04"}, [{kind: "reward", day: "2027-01-05"}], "2027-01-05"), ["2027-01-08"]);
});

test("odkaz pro dítě: stejná čísla jako v aplikaci", () => {
  const a = {...A, currency: "CZK", to_stash: 0}, moves = [inn("2027-01-04", 1000), {id: "j", kind: "job", day: "2027-01-05", extra: 15, note: "Tráva"}];
  const k = kidView(a, moves, [{id: "g", name: "Kolo", amount: 2000}, {id: "h", name: "Míč", amount: 300}], "2027-01-12");
  assert.equal(k.bank, 1010); assert.equal(k.earned, 10); assert.equal(k.jobSum, 15);
  assert.equal(k.goals[1].got, true); assert.equal(k.goals[0].pct, 50); assert.ok(k.goals[0].day > "2027-01-12");
  assert.equal(k.next, "2027-01-15");
  assert.equal(moves.length, 2);
});

test("Co kdyby a nastavení počítají rok stejně, ať je den výplaty jakýkoli", () => {
  for (const period of ["week", "month"]) for (const pay_day of [1, 5, 7]) for (const today of ["2026-12-31", "2027-01-04", "2027-02-28"]){
    const a = {...A, currency: "CZK", period, pay_day, int_to: today}, f = forecast(a, [], today, pocketSpan(a, today, 12), {deposit: 50}).at(-1);
    assert.equal(f.bal, afterYear(a, 50, today)); assert.equal(f.put, period === "week" ? 2600 : 600);
  }
  assert.deepEqual([3, 12, 36].map(m => pocketSpan({period: "week"}, "2026-12-31", m) / 7), [13, 52, 156]);
});
