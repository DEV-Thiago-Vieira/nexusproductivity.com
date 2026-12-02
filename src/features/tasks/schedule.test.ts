import { test } from "node:test";
import assert from "node:assert/strict";
import {
  appliesOn,
  describeSchedule,
  isRepeating,
  isValidSchedule,
  kindOf,
  pastIssue,
  scheduledState,
  tasksForDay,
  toggleWeekday,
} from "./schedule.ts";
import type { Schedule, Task } from "../../shared/lib/types.ts";

const MON = "2026-01-05";
const TUE = "2026-01-06";
const WED = "2026-01-07";

test("normal aparece todo dia", () => {
  assert.ok(appliesOn({ type: "normal" }, MON));
});

test("periódica aparece só nos dias da semana escolhidos", () => {
  const mwf = { type: "periodic", weekdays: [1, 3, 5] } as const;
  assert.ok(appliesOn({ ...mwf, weekdays: [...mwf.weekdays] }, MON));
  assert.ok(!appliesOn({ ...mwf, weekdays: [...mwf.weekdays] }, TUE));
  assert.ok(appliesOn({ ...mwf, weekdays: [...mwf.weekdays] }, WED));
  assert.ok(appliesOn({ type: "periodic", weekdays: [0] }, "2026-01-04"));
});

test("agendada aparece a partir da data", () => {
  const s = { type: "scheduled", date: TUE } as const;
  assert.ok(!appliesOn(s, MON));
  assert.ok(appliesOn(s, TUE));
  assert.ok(appliesOn(s, WED));
});

test("tasksForDay filtra mantendo a ordem", () => {
  const tasks: Task[] = [
    { id: "a", text: "a", priority: false, doneOn: null, goalId: null, linkedOn: null, type: "periodic", weekdays: [2] },
    { id: "b", text: "b", priority: false, doneOn: null, goalId: null, linkedOn: null, type: "normal" },
    { id: "c", text: "c", priority: false, doneOn: null, goalId: null, linkedOn: null, type: "scheduled", date: WED },
  ];
  assert.deepEqual(tasksForDay(tasks, MON).map((t) => t.id), ["b"]);
  assert.deepEqual(tasksForDay(tasks, TUE).map((t) => t.id), ["a", "b"]);
  assert.deepEqual(tasksForDay(tasks, WED).map((t) => t.id), ["b", "c"]);
});

test("toggleWeekday liga e desliga mantendo a ordem", () => {
  assert.deepEqual(toggleWeekday([1, 5], 3), [1, 3, 5]);
  assert.deepEqual(toggleWeekday([1, 3, 5], 3), [1, 5]);
});

test("isValidSchedule exige dias ou data válida", () => {
  assert.ok(isValidSchedule({ type: "normal" }));
  assert.ok(!isValidSchedule({ type: "periodic", weekdays: [] }));
  assert.ok(isValidSchedule({ type: "periodic", weekdays: [2] }));
  assert.ok(!isValidSchedule({ type: "scheduled", date: "" }));
  assert.ok(!isValidSchedule({ type: "scheduled", date: "2026-02-30" }));
  assert.ok(isValidSchedule({ type: "scheduled", date: MON }));
  assert.ok(isValidSchedule({ type: "interval", every: 2, start: MON }));
  assert.ok(isValidSchedule({ type: "interval", every: 30, start: MON }));
  assert.ok(!isValidSchedule({ type: "interval", every: 1, start: MON }));
  assert.ok(!isValidSchedule({ type: "interval", every: 31, start: MON }));
  assert.ok(!isValidSchedule({ type: "interval", every: 2.5, start: MON }));
  assert.ok(!isValidSchedule({ type: "interval", every: Number.NaN, start: MON }));
  assert.ok(!isValidSchedule({ type: "interval", every: 3, start: "" }));
});

test("a cada X dias: aparece no início e depois de X em X dias", () => {
  const s = { type: "interval", every: 3, start: MON } as const;
  assert.ok(!appliesOn(s, "2026-01-04"));
  assert.ok(appliesOn(s, MON));
  assert.ok(!appliesOn(s, TUE));
  assert.ok(!appliesOn(s, WED));
  assert.ok(appliesOn(s, "2026-01-08"));
  assert.ok(appliesOn(s, "2026-02-01"));
  assert.ok(appliesOn({ type: "interval", every: 7, start: "2026-03-01" }, "2026-03-15"));
  assert.ok(appliesOn({ type: "interval", every: 2, start: "2026-10-31" }, "2026-11-02"));
});

test("isRepeating: periódicas e a cada X dias", () => {
  assert.ok(isRepeating({ type: "periodic", weekdays: [1] }));
  assert.ok(isRepeating({ type: "interval", every: 2, start: MON }));
  assert.ok(!isRepeating({ type: "normal" }));
  assert.ok(!isRepeating({ type: "scheduled", date: MON }));
});

test("scheduledState: do dia, atrasada ou futura", () => {
  assert.equal(scheduledState(TUE, TUE), "today");
  assert.equal(scheduledState(MON, TUE), "overdue");
  assert.equal(scheduledState(WED, TUE), "upcoming");
});

test("isValidSchedule: horário opcional precisa ser HH:MM", () => {
  assert.ok(isValidSchedule({ type: "scheduled", date: MON, time: "14:30" }));
  assert.ok(isValidSchedule({ type: "periodic", weekdays: [1], time: "08:00" }));
  assert.ok(isValidSchedule({ type: "interval", every: 2, start: MON, time: "21:15" }));
  assert.ok(!isValidSchedule({ type: "scheduled", date: MON, time: "25:00" }));
  assert.ok(!isValidSchedule({ type: "periodic", weekdays: [1], time: "" }));
});

test("kindOf: a cada X dias é um modo da periódica", () => {
  assert.equal(kindOf("interval"), "periodic");
  assert.equal(kindOf("periodic"), "periodic");
  assert.equal(kindOf("scheduled"), "scheduled");
  assert.equal(kindOf("normal"), "normal");
});

test("describeSchedule: regra de cada tipo em texto curto, com o horário", () => {
  assert.equal(describeSchedule({ type: "normal" }, MON, "pt"), "Até concluir");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [0, 1, 2, 3, 4, 5, 6] }, MON, "pt"), "Todos os dias");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [1, 2, 3, 4, 5] }, MON, "pt"), "Dias úteis");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [0, 6] }, MON, "pt"), "Fins de semana");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [1, 3, 5], time: "19:00" }, MON, "pt"), "Seg, Qua, Sex · 19:00");
  assert.equal(describeSchedule({ type: "interval", every: 3, start: "2026-01-02" }, MON, "pt"), "A cada 3 dias · desde 2 de jan.");
  assert.equal(describeSchedule({ type: "interval", every: 3, start: "2026-01-20", time: "07:00" }, MON, "pt"), "A cada 3 dias · a partir de 20 de jan. · 07:00");
  assert.equal(describeSchedule({ type: "scheduled", date: "2026-02-10" }, MON, "pt"), "10 de fev.");
  assert.equal(describeSchedule({ type: "scheduled", date: "2027-02-10", time: "14:30" }, MON, "pt"), "10 de fev. de 2027 · 14:30");
  assert.equal(describeSchedule({ type: "scheduled", date: MON }, MON, "pt"), "Hoje");
});

test("periódica com data de início: só vale a partir dela; sem data vale desde sempre", () => {
  const s: Schedule = { type: "periodic", weekdays: [1, 3], start: WED };
  assert.ok(!appliesOn(s, MON));
  assert.ok(appliesOn(s, WED));
  assert.ok(appliesOn(s, "2026-01-12"));
  assert.ok(appliesOn({ type: "periodic", weekdays: [1] }, "2020-01-06"));
  assert.ok(isValidSchedule(s));
  assert.ok(!isValidSchedule({ type: "periodic", weekdays: [1], start: "x" }));
});

test("describeSchedule: periódica futura mostra a partir de quando vale", () => {
  assert.equal(describeSchedule({ type: "periodic", weekdays: [1, 3, 5], start: "2026-01-20" }, MON, "pt"), "Seg, Qua, Sex · a partir de 20 de jan.");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [0, 1, 2, 3, 4, 5, 6], start: "2027-02-01" }, MON, "pt"), "Todos os dias · a partir de 1 de fev. de 2027");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [1], start: MON }, MON, "pt"), "Seg");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [1], start: "2025-12-01" }, MON, "pt"), "Seg");
});

test("describeSchedule em inglês", () => {
  assert.equal(describeSchedule({ type: "normal" }, MON, "en"), "Until done");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [0, 1, 2, 3, 4, 5, 6] }, MON, "en"), "Every day");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [1, 2, 3, 4, 5] }, MON, "en"), "Weekdays");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [0, 6] }, MON, "en"), "Weekends");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [1, 3, 5], time: "19:00" }, MON, "en"), "Mon, Wed, Fri · 19:00");
  assert.equal(describeSchedule({ type: "interval", every: 3, start: "2026-01-02" }, MON, "en"), "Every 3 days · since Jan 2");
  assert.equal(describeSchedule({ type: "interval", every: 3, start: "2026-01-20", time: "07:00" }, MON, "en"), "Every 3 days · from Jan 20 · 07:00");
  assert.equal(describeSchedule({ type: "scheduled", date: "2026-02-10" }, MON, "en"), "Feb 10");
  assert.equal(describeSchedule({ type: "scheduled", date: "2027-02-10", time: "14:30" }, MON, "en"), "Feb 10, 2027 · 14:30");
  assert.equal(describeSchedule({ type: "scheduled", date: MON }, MON, "en"), "Today");
});

test("describeSchedule em espanhol", () => {
  assert.equal(describeSchedule({ type: "normal" }, MON, "es"), "Hasta completar");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [0, 1, 2, 3, 4, 5, 6] }, MON, "es"), "Todos los días");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [1, 2, 3, 4, 5] }, MON, "es"), "Días laborables");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [0, 6] }, MON, "es"), "Fines de semana");
  assert.equal(describeSchedule({ type: "periodic", weekdays: [1, 3, 5], time: "19:00" }, MON, "es"), "Lun, Mié, Vie · 19:00");
  assert.equal(describeSchedule({ type: "interval", every: 3, start: "2026-01-02" }, MON, "es"), "Cada 3 días · desde el 2 ene");
  assert.equal(describeSchedule({ type: "interval", every: 3, start: "2026-01-20", time: "07:00" }, MON, "es"), "Cada 3 días · a partir del 20 ene · 07:00");
  assert.equal(describeSchedule({ type: "scheduled", date: "2027-02-10", time: "14:30" }, MON, "es"), "10 feb 2027 · 14:30");
  assert.equal(describeSchedule({ type: "scheduled", date: MON }, MON, "es"), "Hoy");
});

test("pastIssue barra agendada em dia que já passou", () => {
  const today = "2026-12-02";
  assert.equal(pastIssue({ type: "scheduled", date: "2026-12-01" }, null, today, "10:00"), "date");
  assert.equal(pastIssue({ type: "scheduled", date: today }, null, today, "10:00"), null);
  assert.equal(pastIssue({ type: "scheduled", date: "2026-12-03", time: "08:00" }, null, today, "10:00"), null);
});

test("pastIssue barra horário que já passou hoje, mas não o minuto seguinte", () => {
  const today = "2026-12-02";
  assert.equal(pastIssue({ type: "scheduled", date: today, time: "09:59" }, null, today, "10:00"), "time");
  assert.equal(pastIssue({ type: "scheduled", date: today, time: "10:00" }, null, today, "10:00"), "time");
  assert.equal(pastIssue({ type: "scheduled", date: today, time: "10:01" }, null, today, "10:00"), null);
});

test("pastIssue deixa periódicas com qualquer horário, mas não início no passado", () => {
  const today = "2026-12-02";
  assert.equal(pastIssue({ type: "periodic", weekdays: [1], time: "06:00" }, null, today, "10:00"), null);
  assert.equal(pastIssue({ type: "periodic", weekdays: [1], start: "2026-11-30" }, null, today, "10:00"), "date");
  assert.equal(pastIssue({ type: "interval", every: 2, start: "2026-11-30" }, null, today, "10:00"), "date");
  assert.equal(pastIssue({ type: "interval", every: 2, start: today, time: "06:00" }, null, today, "10:00"), null);
});

test("pastIssue ao editar só olha o que mudou", () => {
  const today = "2026-12-02";
  const overdue: Schedule = { type: "scheduled", date: "2026-11-20", time: "08:00" };
  assert.equal(pastIssue(overdue, overdue, today, "10:00"), null);
  assert.equal(pastIssue({ ...overdue, time: "09:00" }, overdue, today, "10:00"), "time");
  assert.equal(pastIssue({ ...overdue, date: "2026-11-25" }, overdue, today, "10:00"), "date");
  const interval: Schedule = { type: "interval", every: 3, start: "2026-10-01" };
  assert.equal(pastIssue({ ...interval, every: 4 }, interval, today, "10:00"), null);
});
