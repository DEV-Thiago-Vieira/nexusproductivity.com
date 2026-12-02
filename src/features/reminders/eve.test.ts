import { test } from "node:test";
import assert from "node:assert/strict";
import type { Task } from "../../shared/lib/types.ts";
import { EVE_TIME, eveSummary, eveTag, nextEveTime, tomorrowScheduled } from "./eve.ts";

const MON = "2026-11-30";
const TUE = "2026-12-01";

const task = (id: string, over: Partial<Task> = {}): Task =>
  ({ id, text: id, priority: false, type: "scheduled", date: TUE, doneOn: null, goalId: null, linkedOn: null, ...over }) as Task;

test("tomorrowScheduled keeps only tomorrow's scheduled tasks, timed first in order", () => {
  const tasks = [
    task("untimed"),
    task("ten", { time: "10:00" } as Partial<Task>),
    task("eight", { time: "08:00" } as Partial<Task>),
    task("today", { date: MON, time: "09:00" } as Partial<Task>),
    task("later", { date: "2026-12-02" } as Partial<Task>),
    task("periodic", { type: "periodic", weekdays: [2], time: "07:00" } as Partial<Task>),
    task("normal", { type: "normal" } as Partial<Task>),
  ];
  assert.deepEqual(
    tomorrowScheduled(tasks, MON).map((t) => t.id),
    ["eight", "ten", "untimed"],
  );
});

test("tomorrowScheduled skips tasks already done", () => {
  assert.deepEqual(tomorrowScheduled([task("done", { doneOn: MON })], MON), []);
});

test("eveSummary counts tomorrow's tasks and lists the first three", () => {
  const one = eveSummary([task("Dentist", { time: "09:30" } as Partial<Task>)], "en");
  assert.deepEqual(one, { title: "Tomorrow you have 1 scheduled task", body: "09:30 Dentist" });
  const many = ["A", "B", "C", "D", "E"].map((text) => task(text, { text }));
  assert.deepEqual(eveSummary(many, "pt"), { title: "Amanhã você tem 5 tarefas agendadas", body: "A · B · C · e mais 2" });
  assert.equal(eveSummary(many, "es")?.title, "Mañana tienes 5 tareas programadas");
  assert.equal(eveSummary([], "en"), null);
});

test("nextEveTime is 20:00 only before 20:00 and when tomorrow has scheduled tasks", () => {
  const tasks = [task("a")];
  assert.equal(EVE_TIME, "20:00");
  assert.equal(nextEveTime(tasks, MON, "19:59"), "20:00");
  assert.equal(nextEveTime(tasks, MON, "20:00"), null);
  assert.equal(nextEveTime([], MON, "08:00"), null);
});

test("eveTag is the same for the app and the server on the same day", () => {
  assert.equal(eveTag(MON), "eve:2026-11-30");
});
