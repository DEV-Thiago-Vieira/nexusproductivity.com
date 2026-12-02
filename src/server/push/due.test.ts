import { test } from "node:test";
import assert from "node:assert/strict";
import type { Task } from "../../shared/lib/types.ts";
import { canonicalTimeZone, dueReminders, windowKeys, zonedKeys } from "./due.ts";

const MON = "2026-11-30";

const task = (id: string, over: Partial<Task>): Task =>
  ({ id, text: id, priority: false, type: "periodic", weekdays: [1], doneOn: null, goalId: null, linkedOn: null, ...over }) as Task;

const at = (iso: string) => new Date(iso);

test("zonedKeys: dia e horário no fuso do usuário", () => {
  const now = at("2026-11-30T11:00:30Z");
  assert.deepEqual(zonedKeys(now, "America/Sao_Paulo"), { day: MON, time: "08:00" });
  assert.deepEqual(zonedKeys(now, "Asia/Tokyo"), { day: MON, time: "20:00" });
  assert.deepEqual(zonedKeys(now, "UTC"), { day: MON, time: "11:00" });
  assert.deepEqual(zonedKeys(at("2026-11-30T23:30:00Z"), "Asia/Tokyo"), { day: "2026-12-01", time: "08:30" });
  assert.deepEqual(zonedKeys(at("2026-12-01T00:00:00Z"), "UTC"), { day: "2026-12-01", time: "00:00" });
});

test("zonedKeys respeita o horário de verão", () => {
  assert.deepEqual(zonedKeys(at("2026-07-01T12:00:00Z"), "America/New_York"), { day: "2026-07-01", time: "08:00" });
  assert.deepEqual(zonedKeys(at("2026-12-01T12:00:00Z"), "America/New_York"), { day: "2026-12-01", time: "07:00" });
});

test("canonicalTimeZone: aceita só fusos IANA conhecidos", () => {
  assert.equal(canonicalTimeZone("America/Sao_Paulo"), "America/Sao_Paulo");
  assert.equal(canonicalTimeZone("utc"), "UTC");
  for (const bad of ["Marte/Base", "", "x".repeat(65), 3, null, undefined]) assert.equal(canonicalTimeZone(bad), null, String(bad));
});

const tasks = [
  task("remedio", { time: "08:00" }),
  task("cafe", { time: "08:02" }),
  task("feita", { time: "08:00", doneOn: MON }),
  task("terca", { weekdays: [2], time: "08:00" }),
  task("sem-hora", {}),
  task("consulta", { type: "scheduled", date: MON, time: "07:59" } as Partial<Task>),
];

const due = (list: Task[], timeZone: string, now: Date, minutes: number) => dueReminders(list, windowKeys(timeZone, now, minutes));

const ids = (due: ReturnType<typeof dueReminders>) => due.map((d) => `${d.task.id}@${d.day} ${d.time}`).sort();

test("windowKeys: um minuto por vez, do atual para trás, no fuso do usuário", () => {
  assert.deepEqual(windowKeys("America/Sao_Paulo", at("2026-11-30T11:02:59Z"), 3), [
    { day: MON, time: "08:02" },
    { day: MON, time: "08:01" },
    { day: MON, time: "08:00" },
  ]);
  assert.deepEqual(windowKeys("UTC", at("2026-12-01T00:00:30Z"), 2), [
    { day: "2026-12-01", time: "00:00" },
    { day: MON, time: "23:59" },
  ]);
});

test("windowKeys: na volta do horário de verão o mesmo horário local aparece uma vez só", () => {
  const keys = windowKeys("America/New_York", at("2026-11-01T06:00:00Z"), 61);
  assert.equal(new Set(keys.map((k) => `${k.day} ${k.time}`)).size, keys.length);
  assert.equal(keys.length, 60);
});

test("dueReminders: lembretes pendentes dentro da janela, no fuso do usuário", () => {
  assert.deepEqual(ids(due(tasks, "America/Sao_Paulo", at("2026-11-30T11:03:10Z"), 5)), [
    `cafe@${MON} 08:02`,
    `consulta@${MON} 07:59`,
    `remedio@${MON} 08:00`,
  ]);
  assert.deepEqual(ids(due(tasks, "America/Sao_Paulo", at("2026-11-30T11:00:00Z"), 1)), [`remedio@${MON} 08:00`]);
});

test("dueReminders: fora da janela não entra", () => {
  assert.deepEqual(ids(due(tasks, "America/Sao_Paulo", at("2026-11-30T11:05:00Z"), 5)), [`cafe@${MON} 08:02`]);
  assert.deepEqual(ids(due(tasks, "America/Sao_Paulo", at("2026-11-30T10:59:00Z"), 5)), [`consulta@${MON} 07:59`]);
});

test("dueReminders: mesmo instante, fusos diferentes, tarefas diferentes", () => {
  assert.deepEqual(ids(due(tasks, "Asia/Tokyo", at("2026-11-29T23:00:00Z"), 1)), [`remedio@${MON} 08:00`]);
  assert.deepEqual(ids(due(tasks, "UTC", at("2026-11-29T23:00:00Z"), 1)), []);
});

test("dueReminders: janela que cruza a meia-noite usa o dia de cada minuto", () => {
  const late = [task("noite", { weekdays: [1], time: "23:58" }), task("madrugada", { weekdays: [2], time: "00:01" })];
  assert.deepEqual(ids(due(late, "UTC", at("2026-12-01T00:01:00Z"), 5)), [`madrugada@2026-12-01 00:01`, `noite@${MON} 23:58`]);
});
