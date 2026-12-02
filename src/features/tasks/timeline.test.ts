import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, weekdayOf } from "../../shared/lib/dates.ts";
import type { Task, TaskDraft, Weekday } from "../../shared/lib/types.ts";
import { momentOf, nextOccurrence, placeTask } from "./timeline.ts";

const D = "2026-12-02";
const ALL = [0, 1, 2, 3, 4, 5, 6] as Weekday[];

const task = (id: string, draft: Partial<TaskDraft> & Pick<TaskDraft, "type">): Task =>
  ({ id, doneOn: null, linkedOn: null, text: id, priority: false, goalId: null, ...draft }) as Task;

const ids = (tasks: Task[]) => tasks.map((t) => t.id).join(" ");

test("nextOccurrence uses the scheduled date and nothing for normal tasks", () => {
  assert.equal(nextOccurrence(task("a", { type: "scheduled", date: "2026-11-20" }), D), "2026-11-20");
  assert.equal(nextOccurrence(task("a", { type: "normal" }), D), null);
});

test("nextOccurrence finds a periodic task's next day from today", () => {
  const inTwo = weekdayOf(addDays(D, 2)) as Weekday;
  assert.equal(nextOccurrence(task("a", { type: "periodic", weekdays: [inTwo] }), D), addDays(D, 2));
  assert.equal(nextOccurrence(task("a", { type: "periodic", weekdays: ALL }), D), D);
  assert.equal(nextOccurrence(task("a", { type: "periodic", weekdays: ALL, start: "2027-01-10" }), D), "2027-01-10");
});

test("nextOccurrence follows the every-X-days calendar", () => {
  assert.equal(nextOccurrence(task("a", { type: "interval", every: 3, start: addDays(D, -1) }), D), addDays(D, 2));
  assert.equal(nextOccurrence(task("a", { type: "interval", every: 3, start: addDays(D, 5) }), D), addDays(D, 5));
});

test("momentOf applies to scheduled tasks and timed periodic tasks", () => {
  assert.equal(momentOf(task("a", { type: "scheduled", date: D, time: "09:00" }), D), `${D} 09:00`);
  assert.equal(momentOf(task("a", { type: "scheduled", date: D }), D), `${D} `);
  assert.equal(momentOf(task("a", { type: "periodic", weekdays: ALL, time: "07:30" }), D), `${D} 07:30`);
  assert.equal(momentOf(task("a", { type: "periodic", weekdays: ALL }), D), null);
  assert.equal(momentOf(task("a", { type: "normal" }), D), null);
});

test("placeTask puts the 8 am task before the 9 am one", () => {
  const nine = task("9h", { type: "scheduled", date: D, time: "09:00" });
  const eight = task("8h", { type: "scheduled", date: D, time: "08:00" });
  assert.equal(ids(placeTask([nine], eight, D)), "8h 9h");
  assert.equal(ids(placeTask([eight], nine, D)), "8h 9h");
});

test("placeTask orders by date before time and leaves unscheduled tasks alone", () => {
  const list = [
    task("n1", { type: "normal" }),
    task("today10", { type: "scheduled", date: D, time: "10:00" }),
    task("n2", { type: "normal" }),
    task("tomorrow8", { type: "scheduled", date: addDays(D, 1), time: "08:00" }),
    task("n3", { type: "normal" }),
  ];
  assert.equal(ids(placeTask(list, task("today12", { type: "scheduled", date: D, time: "12:00" }), D)), "n1 today10 n2 today12 tomorrow8 n3");
  assert.equal(ids(placeTask(list, task("later", { type: "scheduled", date: addDays(D, 5) }), D)), "n1 today10 n2 tomorrow8 later n3");
  assert.equal(ids(placeTask(list, task("early", { type: "periodic", weekdays: ALL, time: "06:00" }), D)), "n1 early today10 n2 tomorrow8 n3");
});

test("placeTask appends unscheduled tasks or when no other task has a schedule", () => {
  const list = [task("n1", { type: "normal" }), task("p", { type: "periodic", weekdays: ALL })];
  assert.equal(ids(placeTask(list, task("n2", { type: "normal" }), D)), "n1 p n2");
  assert.equal(ids(placeTask(list, task("s", { type: "scheduled", date: D, time: "08:00" }), D)), "n1 p s");
});

test("placeTask keeps the manual order on equal times", () => {
  const list = [task("a", { type: "scheduled", date: D, time: "08:00" }), task("b", { type: "scheduled", date: D, time: "09:00" })];
  assert.equal(ids(placeTask(list, task("c", { type: "scheduled", date: D, time: "08:00" }), D)), "a c b");
});
