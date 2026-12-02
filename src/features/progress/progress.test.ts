import { test } from "node:test";
import assert from "node:assert/strict";
import { describeDay, heatShade, heatmap, heatmapMove, monthLabels, progressTotals, type HeatCell } from "./progress.ts";
import type { AppState, Completion, DayRecord, Goal, Task } from "../../shared/lib/types.ts";

const TODAY = "2026-11-30";

const done = (day: string, n = 1): Completion[] =>
  Array.from({ length: n }, (_, i) => ({ taskId: `t${i}`, goalId: null, day, once: true }));

const record = (day: string, count: number, isDone: boolean): DayRecord => ({ day, count, done: isDone });

const days = (grid: (HeatCell | null)[][]) => grid.map((week) => week.map((c) => c?.day.slice(5) ?? null));

test("heatmap: Sunday-to-Saturday weeks ending in the current week; future days empty", () => {
  const grid = heatmap({ history: [], completions: [], today: TODAY, todayDone: false, weeks: 3 });
  assert.deepEqual(days(grid), [
    ["11-15", "11-16", "11-17", "11-18", "11-19", "11-20", "11-21"],
    ["11-22", "11-23", "11-24", "11-25", "11-26", "11-27", "11-28"],
    ["11-29", "11-30", null, null, null, null, null],
  ]);
  assert.equal(heatmap({ history: [], completions: [], today: TODAY, todayDone: false }).length, 53);
});

test("heatmap: intensity proportional to the highest number of completions in the period", () => {
  const completions = [...done("2026-11-16", 8), ...done("2026-11-17", 1), ...done("2026-11-18", 4), ...done("2026-11-19", 6)];
  const grid = heatmap({ history: [], completions, today: TODAY, todayDone: false, weeks: 3 });
  assert.deepEqual(
    grid[0].map((c) => [c?.count, c?.level]),
    [
      [0, 0],
      [8, 4],
      [1, 1],
      [4, 2],
      [6, 3],
      [0, 0],
      [0, 0],
    ],
  );
  assert.equal(heatmap({ history: [], completions: done("2026-01-01", 9), today: TODAY, todayDone: false, weeks: 1 })[0][1]?.level, 0);
});

test("heatmap: history decides the count and the highlight; no history means no highlight", () => {
  const history = [record("2026-11-23", 3, true), record("2026-11-24", 0, false)];
  const completions = [...done("2026-11-22", 2), ...done("2026-11-23", 1)];
  const [week] = heatmap({ history, completions, today: TODAY, todayDone: false, weeks: 2 });
  assert.deepEqual(
    week.slice(0, 3).map((c) => [c?.count, c?.streak]),
    [
      [2, null],
      [3, true],
      [0, false],
    ],
  );
});

test("heatmap: today uses the current completions and is only highlighted once the day is secured", () => {
  const completions = done(TODAY, 2);
  const pending = heatmap({ history: [], completions, today: TODAY, todayDone: false, weeks: 1 })[0][1];
  const ready = heatmap({ history: [], completions, today: TODAY, todayDone: true, weeks: 1 })[0][1];
  assert.deepEqual([pending?.count, pending?.streak], [2, null]);
  assert.deepEqual([ready?.count, ready?.streak], [2, true]);
});

test("monthLabels: label on the week the month starts; the first only if there is room", () => {
  const at = (weeks: number) => monthLabels(heatmap({ history: [], completions: [], today: TODAY, todayDone: false, weeks }), "pt");
  assert.deepEqual(at(10), [
    { week: 0, label: "out" },
    { week: 5, label: "nov" },
  ]);
  assert.deepEqual(at(12), [
    { week: 2, label: "out" },
    { week: 7, label: "nov" },
  ]);
  assert.deepEqual(at(13), [
    { week: 0, label: "set" },
    { week: 3, label: "out" },
    { week: 8, label: "nov" },
  ]);
  const crowded = heatmap({ history: [], completions: [], today: "2026-11-10", todayDone: false, weeks: 3 });
  assert.deepEqual(monthLabels(crowded, "pt"), [{ week: 1, label: "nov" }]);
});

test("monthLabels: from the first visible week, no label starts outside the visible area", () => {
  const grid = heatmap({ history: [], completions: [], today: TODAY, todayDone: false, weeks: 13 });
  assert.deepEqual(monthLabels(grid, "pt", 2), [
    { week: 3, label: "out" },
    { week: 8, label: "nov" },
  ]);
  assert.deepEqual(monthLabels(grid, "pt", 4), [
    { week: 4, label: "out" },
    { week: 8, label: "nov" },
  ]);
  assert.deepEqual(monthLabels(grid, "pt", 7), [{ week: 8, label: "nov" }]);
  assert.deepEqual(monthLabels(grid, "pt", 0), monthLabels(grid, "pt"));
});

test("heatShade: days that counted for the streak in red; other completions in green; empty uncolored", () => {
  const cell = (count: number, level: HeatCell["level"], streak: boolean | null): HeatCell => ({ day: TODAY, count, level, streak });
  assert.equal(heatShade(cell(0, 0, null)), null);
  assert.equal(heatShade(cell(0, 0, false)), null);
  assert.deepEqual(heatShade(cell(3, 2, true)), { tone: "streak", level: 2 });
  assert.deepEqual(heatShade(cell(3, 4, false)), { tone: "done", level: 4 });
  assert.deepEqual(heatShade(cell(1, 1, null)), { tone: "done", level: 1 });
  assert.deepEqual(heatShade(cell(0, 0, true)), { tone: "streak", level: 1 });
});

test("describeDay: date, completions and whether it counted for the streak", () => {
  const cell = (count: number, streak: boolean | null): HeatCell => ({ day: "2026-11-23", count, level: 0, streak });
  assert.equal(describeDay(cell(0, null), "pt"), "23 de nov. de 2026 · nenhuma tarefa concluída");
  assert.equal(describeDay(cell(1, true), "pt"), "23 de nov. de 2026 · 1 tarefa concluída · contou para a sequência");
  assert.equal(describeDay(cell(3, false), "pt"), "23 de nov. de 2026 · 3 tarefas concluídas · não contou para a sequência");
});

const goal = (id: string, over: Partial<Goal> = {}): Goal => ({
  id,
  title: id,
  start: "2026-11-01",
  end: "2026-12-31",
  featured: false,
  completedOn: null,
  reopenedOn: null,
  closed: null,
  ...over,
});

test("progressTotals: streak with today's preview, cycles, days and completed goals", () => {
  const daily: Task = {
    id: "a",
    text: "a",
    priority: true,
    type: "periodic",
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    doneOn: TODAY,
    goalId: null,
    linkedOn: null,
  };
  const state: AppState = {
    tasks: [daily],
    goals: [goal("g1", { completedOn: "2026-11-20" }), goal("g2"), goal("g3", { end: "2026-11-10" })],
    completions: done(TODAY),
    streak: { length: 9, best: 15, totalCycles: 2, completedDays: 40, lastDay: TODAY },
    history: [],
    showDone: true,
  };
  assert.deepEqual(progressTotals(state, TODAY), {
    streakDays: 10,
    streakCycles: 1,
    bestDays: 15,
    bestCycles: 2,
    totalCycles: 2,
    completedDays: 41,
    goalsDone: 1,
  });
});

test("heatmapMove: arrows move one day (vertical) or one week (horizontal), Home and End go to the edges", () => {
  const grid = heatmap({ history: [], completions: [], today: TODAY, todayDone: false, weeks: 3 });
  const move = (day: string, key: string) => heatmapMove(grid, day, key);
  assert.equal(move("2026-11-22", "ArrowUp"), "2026-11-21");
  assert.equal(move("2026-11-22", "ArrowDown"), "2026-11-23");
  assert.equal(move("2026-11-22", "ArrowLeft"), "2026-11-15");
  assert.equal(move("2026-11-22", "ArrowRight"), "2026-11-29");
  assert.equal(move("2026-11-22", "Home"), "2026-11-15");
  assert.equal(move("2026-11-22", "End"), TODAY);
  assert.equal(move("2026-11-22", "Tab"), "2026-11-22");
});

test("heatmapMove: never leaves the map or moves to future days", () => {
  const grid = heatmap({ history: [], completions: [], today: TODAY, todayDone: false, weeks: 3 });
  assert.equal(heatmapMove(grid, "2026-11-15", "ArrowLeft"), "2026-11-15");
  assert.equal(heatmapMove(grid, "2026-11-15", "ArrowUp"), "2026-11-15");
  assert.equal(heatmapMove(grid, "2026-11-25", "ArrowRight"), "2026-11-25");
  assert.equal(heatmapMove(grid, TODAY, "ArrowDown"), TODAY);
});

test("monthLabels and describeDay in English and Spanish", () => {
  const grid = heatmap({ history: [], completions: [], today: TODAY, todayDone: false, weeks: 13 });
  assert.deepEqual(monthLabels(grid, "en").map((m) => m.label), ["Sep", "Oct", "Nov"]);
  assert.deepEqual(monthLabels(grid, "es").map((m) => m.label), ["sep", "oct", "nov"]);
  const cell = (count: number, streak: boolean | null): HeatCell => ({ day: "2026-11-23", count, level: 0, streak });
  assert.equal(describeDay(cell(0, null), "en"), "Nov 23, 2026 · no tasks completed");
  assert.equal(describeDay(cell(1, true), "en"), "Nov 23, 2026 · 1 task completed · counted toward the streak");
  assert.equal(describeDay(cell(3, false), "en"), "Nov 23, 2026 · 3 tasks completed · did not count toward the streak");
  assert.equal(describeDay(cell(1, false), "es"), "23 nov 2026 · 1 tarea completada · no contó para la racha");
  assert.equal(describeDay(cell(2, true), "es"), "23 nov 2026 · 2 tareas completadas · contó para la racha");
});
