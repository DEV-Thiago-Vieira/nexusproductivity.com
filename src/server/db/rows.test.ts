import { test } from "node:test";
import assert from "node:assert/strict";
import { rowsToState, rowsToTasks, stateToRows } from "./rows.ts";
import { clone, ID, STATE, TODAY } from "../api/fixtures.ts";

test("estado vira linhas com posição e colunas de agendamento", () => {
  const rows = stateToRows(STATE);
  assert.deepEqual(rows.user, {
    streakLength: 3,
    streakBest: 8,
    streakTotalCycles: 1,
    streakCompletedDays: 20,
    streakLastDay: "2026-01-09",
    showDone: false,
  });
  assert.deepEqual(rows.tasks[0], {
    id: ID.p,
    position: 0,
    text: "Ler",
    priority: true,
    type: "periodic",
    weekdays: [1, 3, 5],
    every: null,
    start: "2026-01-01",
    date: null,
    time: "07:30",
    doneOn: "2026-01-09",
    goalId: ID.g,
    linkedOn: "2026-01-02",
  });
  assert.deepEqual(rows.tasks[3], {
    id: ID.n,
    position: 3,
    text: "Mercado",
    priority: false,
    type: "normal",
    weekdays: null,
    every: null,
    start: null,
    date: null,
    time: null,
    doneOn: null,
    goalId: ID.g,
    linkedOn: "2026-01-05",
  });
  assert.deepEqual(rows.goals[1], {
    id: ID.h,
    position: 1,
    title: "Curso",
    start: "2025-10-01",
    end: "2025-12-31",
    featured: false,
    completedOn: "2025-12-20",
    reopenedOn: null,
    closedOn: "2025-12-20",
    closedState: "done",
    closedDone: 2,
    closedTotal: 3,
    closedTaskIds: [ID.gone],
  });
  assert.equal(rows.goals[0].closedOn, null);
  assert.deepEqual(rows.completions[1], { position: 1, taskId: ID.gone, goalId: null, day: "2026-01-07", once: true });
  assert.deepEqual(rows.history, STATE.history);
});

test("linhas voltam ao mesmo estado, na mesma ordem", () => {
  const rows = clone(stateToRows(STATE));
  rows.tasks.reverse();
  rows.goals.reverse();
  rows.completions.reverse();
  assert.deepEqual(rowsToState(rows, TODAY), STATE);
});

test("linhas corrompidas no banco não viram estado", () => {
  const rows = stateToRows(STATE);
  assert.equal(rowsToState({ ...rows, user: { ...rows.user, streakLastDay: null } }, TODAY), null);
  assert.equal(rowsToState({ ...rows, tasks: [{ ...rows.tasks[0], weekdays: "x" }] }, TODAY), null);
});

test("linhas de tarefas viram tarefas válidas, descartando as corrompidas", () => {
  const rows = stateToRows(STATE).tasks;
  assert.deepEqual(rowsToTasks(rows), STATE.tasks);
  assert.deepEqual(rowsToTasks([{ ...rows[0], weekdays: "x" }, { ...rows[2], time: "25:00" }, rows[1]]), [STATE.tasks[1]]);
});
