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

test("nextOccurrence usa a data da agendada e nada para a normal", () => {
  assert.equal(nextOccurrence(task("a", { type: "scheduled", date: "2026-11-20" }), D), "2026-11-20");
  assert.equal(nextOccurrence(task("a", { type: "normal" }), D), null);
});

test("nextOccurrence acha o próximo dia de uma periódica a partir de hoje", () => {
  const inTwo = weekdayOf(addDays(D, 2)) as Weekday;
  assert.equal(nextOccurrence(task("a", { type: "periodic", weekdays: [inTwo] }), D), addDays(D, 2));
  assert.equal(nextOccurrence(task("a", { type: "periodic", weekdays: ALL }), D), D);
  assert.equal(nextOccurrence(task("a", { type: "periodic", weekdays: ALL, start: "2027-01-10" }), D), "2027-01-10");
});

test("nextOccurrence segue o calendário da tarefa a cada X dias", () => {
  assert.equal(nextOccurrence(task("a", { type: "interval", every: 3, start: addDays(D, -1) }), D), addDays(D, 2));
  assert.equal(nextOccurrence(task("a", { type: "interval", every: 3, start: addDays(D, 5) }), D), addDays(D, 5));
});

test("momentOf vale para agendadas e para periódicas com horário", () => {
  assert.equal(momentOf(task("a", { type: "scheduled", date: D, time: "09:00" }), D), `${D} 09:00`);
  assert.equal(momentOf(task("a", { type: "scheduled", date: D }), D), `${D} `);
  assert.equal(momentOf(task("a", { type: "periodic", weekdays: ALL, time: "07:30" }), D), `${D} 07:30`);
  assert.equal(momentOf(task("a", { type: "periodic", weekdays: ALL }), D), null);
  assert.equal(momentOf(task("a", { type: "normal" }), D), null);
});

test("placeTask põe a das 8h antes da das 9h", () => {
  const nine = task("9h", { type: "scheduled", date: D, time: "09:00" });
  const eight = task("8h", { type: "scheduled", date: D, time: "08:00" });
  assert.equal(ids(placeTask([nine], eight, D)), "8h 9h");
  assert.equal(ids(placeTask([eight], nine, D)), "8h 9h");
});

test("placeTask ordena por data antes da hora e respeita as tarefas sem agenda", () => {
  const list = [
    task("n1", { type: "normal" }),
    task("hoje10", { type: "scheduled", date: D, time: "10:00" }),
    task("n2", { type: "normal" }),
    task("amanha8", { type: "scheduled", date: addDays(D, 1), time: "08:00" }),
    task("n3", { type: "normal" }),
  ];
  assert.equal(ids(placeTask(list, task("hoje12", { type: "scheduled", date: D, time: "12:00" }), D)), "n1 hoje10 n2 hoje12 amanha8 n3");
  assert.equal(ids(placeTask(list, task("depois", { type: "scheduled", date: addDays(D, 5) }), D)), "n1 hoje10 n2 amanha8 depois n3");
  assert.equal(ids(placeTask(list, task("cedo", { type: "periodic", weekdays: ALL, time: "06:00" }), D)), "n1 cedo hoje10 n2 amanha8 n3");
});

test("placeTask põe no fim a tarefa sem agenda ou quando não há outras com agenda", () => {
  const list = [task("n1", { type: "normal" }), task("p", { type: "periodic", weekdays: ALL })];
  assert.equal(ids(placeTask(list, task("n2", { type: "normal" }), D)), "n1 p n2");
  assert.equal(ids(placeTask(list, task("s", { type: "scheduled", date: D, time: "08:00" }), D)), "n1 p s");
});

test("placeTask mantém a ordem manual quando o horário empata", () => {
  const list = [task("a", { type: "scheduled", date: D, time: "08:00" }), task("b", { type: "scheduled", date: D, time: "09:00" })];
  assert.equal(ids(placeTask(list, task("c", { type: "scheduled", date: D, time: "08:00" }), D)), "a c b");
});
