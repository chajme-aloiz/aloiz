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

const { dueNotes } = await import("../lib/notify.ts");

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
