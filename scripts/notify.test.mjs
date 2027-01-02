import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith(".") && !/\.[a-z]+$/i.test(specifier)) {
      try {
        return nextResolve(specifier + ".ts", context);
      } catch {}
    }
    return nextResolve(specifier, context);
  },
});

const { habitNote, dueNotes, snoozedNote, snoozeKey, parseSnooze } = await import("../lib/notify.ts");

const now = new Date("2025-01-15T12:00:00.000Z");
const settings = {
  tz: "Europe/Prague",
  morning_on: false,
  evening_on: false,
  pending_on: false,
  weekly_on: false,
};
const item = {
  id: "shared-task",
  user_id: "creator",
  remind_user_id: "reminder-setter",
  child_id: null,
  type: "ukol",
  title: "Test reminder",
  due_date: "2025-01-15",
  due_time: "13:00",
  place: "",
  done: false,
  repeat_rule: "",
  repeat_until: "",
  skip_dates: [],
  remind: "0",
};

test("item reminder is sent only to its setter", () => {
  assert.equal(dueNotes(now, settings, [item], [], 20, "another-member").length, 0);
  assert.equal(dueNotes(now, settings, [item], [], 20, "reminder-setter").length, 1);
});

test("legacy item reminder falls back to the item creator", () => {
  const legacy = { ...item, remind_user_id: undefined };
  assert.equal(dueNotes(now, settings, [legacy], [], 20, "reminder-setter").length, 0);
  assert.equal(dueNotes(now, settings, [legacy], [], 20, "creator").length, 1);
});

test("an explicitly unowned reminder is not delivered to another member", () => {
  const unowned = { ...item, remind_user_id: null };
  assert.equal(dueNotes(now, settings, [unowned], [], 20, "creator").length, 0);
});

test("profile-default reminders remain independent of the explicit reminder owner", () => {
  const event = { ...item, type: "udalost", remind: "", due_time: "13:00" };
  const profile = { ...settings, event_lead: 60 };
  assert.equal(dueNotes(new Date("2025-01-15T11:00:00.000Z"), profile, [event], [], 20, "another-member").length, 1);
});

test("all-day reminder on the day fires at the chosen time", () => {
  const own = { ...item, due_time: "", remind: "-870" }; // 14:30 v ten den
  const at = (iso) => dueNotes(new Date(iso), settings, [own], [], 20, "reminder-setter").length;
  assert.equal(at(own.due_date + "T13:25:00.000Z"), 0);
  assert.equal(at(own.due_date + "T13:31:00.000Z"), 1);
});

const snz = (over = {}, at = "2025-01-15T18:00:00.000Z", kind = "i") =>
  snoozedNote(snoozeKey(kind, item.id, "2025-01-15"), new Date(at), settings, [{ ...item, ...over }], []);

test("item reminder links to the snooze dialog and offers Done only for tasks", () => {
  const n = dueNotes(now, settings, [item], [], 20, "reminder-setter")[0];
  assert.equal(n.url, "/?odlozit=shared-task&den=2025-01-15");
  assert.equal(n.act.task, true);
  assert.equal(dueNotes(now, settings, [{ ...item, type: "udalost" }], [], 20, "reminder-setter")[0].act.task, false);
});

test("snoozed reminder is rebuilt from the current item", () => {
  assert.match(snz({ title: "Renamed" }).title, /Renamed/);
  assert.match(snz({}, "2025-01-15T11:30:00.000Z").body, /13:00 · Za 30 min/);
  assert.match(snz().body, /13:00$/); // termín už minul
  assert.match(snz({ due_date: "" }).body, /Dnes/);
});

test("snoozed reminder of a done or deleted item is dropped", () => {
  assert.equal(snz({ done: true }), null);
  assert.equal(snoozedNote(snoozeKey("i", "missing", "2025-01-15"), now, settings, [item], []), null);
  const daily = { repeat_rule: "daily", due_date: "2025-01-10" };
  assert.equal(snz({ ...daily, done_dates: ["2025-01-15"] }), null);
  assert.ok(snz({ ...daily, done_dates: ["2025-01-14"] }));
});

test("snoozed pending check fires only while the task is open", () => {
  const ev = { ...item, id: "ev", type: "udalost", due_date: "2025-01-16" };
  const run = (done) => snoozedNote(snoozeKey("p", "ev", "2025-01-16"), new Date("2025-01-15T18:00:00Z"), settings,
    [ev, { ...item, id: "t", parent_id: "ev", due_date: "", done }], []);
  assert.equal(run(false).act.kind, "p");
  assert.equal(run(true), null);
});

test("snooze key rejects foreign input", () => {
  assert.equal(parseSnooze("snooze:i:a:b:2025-01-15"), null);
  assert.equal(parseSnooze("morning:2025-01-15"), null);
});

test("done ticket is bound to its content and expires", async () => {
  process.env.CRON_SECRET = "x";
  const { doneTicket, readDoneTicket } = await import("../lib/push-act.ts");
  const t = doneTicket("u1", "i1", "2025-01-15");
  assert.equal(readDoneTicket(t).i, "i1");
  assert.equal(readDoneTicket(t, Date.now() + 4 * 86400_000), null);
  const [, sig] = t.split(".");
  assert.equal(readDoneTicket(Buffer.from(JSON.stringify({ u: "u2", i: "i1", o: "2025-01-15", x: Date.now() + 1e6 })).toString("base64url") + "." + sig), null);
  assert.equal(readDoneTicket("nonsense"), null);
});

test("moving the item to a new time the same day produces a new reminder", () => {
  // Klíč se zapisuje do notify_log; stejný klíč by se už podruhé neposlal
  const at = (time, iso) => dueNotes(new Date(iso), settings, [{ ...item, due_time: time }], [], 20, "reminder-setter")[0].key;
  assert.notEqual(at("04:57", "2025-01-15T03:57:00Z"), at("07:37", "2025-01-15T06:37:00Z"));
  assert.equal(at("04:57", "2025-01-15T03:57:00Z"), at("04:57", "2025-01-15T04:00:00Z"));
});

test("dárek: 14 a 3 dny před oslavou v 9:00, s datem oslavy a bez slova Úkol; po odškrtnutí ticho", () => {
  const gift = { id: "g", user_id: "u", remind_user_id: "u", child_id: "c", type: "ukol", kind: "gift", title: "Dárek: Babička", due_date: "2024-01-28", end_date: "2024-01-28",
    due_time: "", place: "", done: false, repeat_rule: "yearly", repeat_until: "", skip_dates: [], done_dates: [], remind: "18180,2340", is_private: true };
  const at = (iso, it = gift) => dueNotes(new Date(iso), { ...settings, morning_on: false }, [it], [{ id: "c", name: "Petr" }], 20, "u").filter((n) => n.key.startsWith("item:"));
  const [n] = at("2025-01-15T08:05:00Z"); // oslava 29. 1.
  assert.equal(n.title, "Dárek: Babička"); assert.match(n.body, /29\.\s?1\./);
  assert.equal(at("2025-01-26T08:05:00Z").length, 1);
  assert.equal(at("2025-01-20T08:05:00Z").length, 0);
  assert.equal(at("2025-01-26T08:05:00Z", { ...gift, done_dates: ["2025-01-28"] }).length, 0);
});

test("habit reminder carries Done and Snooze for the habit and its day", () => {
  const n = habitNote("h1", "2025-01-15", "habit:h1:2025-01-15", "Cvičit", "dnes ještě ne");
  assert.equal(n.act.kind, "h");
  assert.equal(n.act.item, "h1");
  assert.equal(n.act.occ, "2025-01-15");
  assert.equal(n.act.task, true);
});

test("evening summary mentions habits left for today only when there are some", () => {
  const evening = { ...settings, evening_on: true }, at = new Date("2025-01-15T18:05:00.000Z");
  const lines = { head: "NÁVYKY NA DNES", morning: () => [], evening: () => ["· Cvičit, Číst"] };
  const body = (h) => dueNotes(at, evening, [item], [], 20, "creator", undefined, undefined, h).map((n) => n.body).join("\n");
  assert.match(body(lines), /NÁVYKY NA DNES\n· Cvičit, Číst/);
  assert.doesNotMatch(body(undefined), /NÁVYKY/);
});

test("výpadek: připomínka dorazí i po půl hodině a řekne, kolik opravdu zbývá", () => {
  const ev = { ...item, id: "late", type: "udalost", remind: "60", due_time: "14:00", remind_user_id: "reminder-setter" };
  const at = (iso, over = {}) => dueNotes(new Date(iso), settings, [{ ...ev, ...over }], [], 60, "reminder-setter");
  const first = at("2025-01-15T12:00:00.000Z")[0], late = at("2025-01-15T12:40:00.000Z")[0];
  assert.match(first.body, /Za 1 h|Za hodinu/); assert.match(late.body, /Za 20 min/); assert.equal(first.key, late.key);
  assert.equal(at("2025-01-15T13:01:00.000Z").length, 0);
  // Založeno až po čase připomínky: dlouho zpětně ne
  assert.equal(at("2025-01-15T12:40:00.000Z", { created_ms: Date.parse("2025-01-15T12:30:00Z") }).length, 0);
});
