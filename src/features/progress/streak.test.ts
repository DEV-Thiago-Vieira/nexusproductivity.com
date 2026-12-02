import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays } from "../../shared/lib/dates.ts";
import { ALL_WEEKDAYS } from "../tasks/schedule.ts";
import { completesCycle, cyclesIn, dayStatus, progressView, rollover } from "./streak.ts";
import type { AppState, Task, Weekday } from "../../shared/lib/types.ts";

const D0 = "2026-01-01";
const THU: Weekday = 4;

const per = (
  id: string,
  doneOn: string | null = null,
  weekdays: Weekday[] = ALL_WEEKDAYS,
  priority = true,
): Task => ({ id, text: id, priority, type: "periodic", weekdays, doneOn, goalId: null, linkedOn: null });
const normal = (id: string, doneOn: string | null = null, priority = false): Task => ({
  id,
  text: id,
  priority,
  type: "normal",
  doneOn,
  goalId: null, linkedOn: null,
});
const sched = (id: string, date: string, doneOn: string | null = null, priority = false): Task => ({
  id,
  text: id,
  priority,
  type: "scheduled",
  date,
  doneOn,
  goalId: null, linkedOn: null,
});
const every = (id: string, n: number, start: string, doneOn: string | null = null, priority = true): Task => ({
  id,
  text: id,
  priority,
  type: "interval",
  every: n,
  start,
  doneOn,
  goalId: null, linkedOn: null,
});

const start = (tasks: Task[] = [per("a")]): AppState => ({
  tasks,
  goals: [],
  completions: [],
  streak: { length: 0, best: 0, totalCycles: 0, completedDays: 0, lastDay: D0 },
  history: [],
  showDone: true,
});

const completeToday = (s: AppState): AppState => ({
  ...s,
  tasks: s.tasks.map((t) => (t.priority ? { ...t, doneOn: s.streak.lastDay } : t)),
});

const nextDay = (s: AppState) => rollover(s, addDays(s.streak.lastDay, 1));

const view = (s: AppState) => {
  const v = progressView(s.streak, s.tasks, s.streak.lastDay);
  return `${v.current}/${v.goal} c${v.totalCycles}`;
};

const stats = (s: AppState) => {
  const v = progressView(s.streak, s.tasks, s.streak.lastDay);
  return {
    atual: [v.streakDays, v.streakCycles],
    melhor: [v.bestDays, v.bestCycles],
    total: v.totalCycles,
    dias: v.completedDays,
  };
};

const days = (s: AppState, n: number) => {
  for (let i = 0; i < n; i++) s = nextDay(completeToday(s));
  return s;
};

test("a day with priority tasks is done when all applicable ones are completed", () => {
  assert.equal(dayStatus([per("a", D0), per("b", D0)], D0), "done");
  assert.equal(dayStatus([per("a", D0), per("b")], D0), "failed");
  assert.equal(dayStatus([per("a", "2025-12-31")], D0), "failed");
  assert.equal(dayStatus([per("a", D0, [THU]), per("b", null, [1])], D0), "done");
  assert.equal(dayStatus([per("a"), normal("n", D0)], D0), "failed");
  assert.equal(dayStatus([per("a", D0), per("b", null, ALL_WEEKDAYS, false), normal("n")], D0), "done");
});

test("any task type can be a priority", () => {
  assert.equal(dayStatus([normal("n", null, true)], D0), "failed");
  assert.equal(dayStatus([normal("n", D0, true)], D0), "done");
  assert.equal(dayStatus([sched("s", addDays(D0, 1), null, true), normal("n", D0)], D0), "done");
  assert.equal(dayStatus([sched("s", addDays(D0, -2), null, true), normal("n", D0)], D0), "failed");
  assert.equal(dayStatus([every("e", 2, D0), normal("n", addDays(D0, 1))], addDays(D0, 1)), "done");
  assert.equal(dayStatus([every("e", 2, D0), normal("n", addDays(D0, 2))], addDays(D0, 2)), "failed");
});

test("a day without priority tasks is done if at least one task was completed", () => {
  assert.equal(dayStatus([normal("n", D0), normal("m")], D0), "done");
  assert.equal(dayStatus([sched("s", D0, D0)], D0), "done");
  assert.equal(dayStatus([per("a", D0, ALL_WEEKDAYS, false)], D0), "done");
  assert.equal(dayStatus([per("a", null, [1]), normal("n", D0)], D0), "done");

  let s = start([normal("n")]);
  s = { ...s, tasks: [normal("n", D0)] };
  assert.equal(view(s), "1/3 c0");
  s = nextDay(s);
  assert.equal(view(s), "1/3 c0");
  assert.equal(s.streak.length, 1);
});

test("a day with nothing done resets the streak", () => {
  assert.equal(dayStatus([], D0), "failed");
  assert.equal(dayStatus([normal("n")], D0), "failed");
  assert.equal(dayStatus([normal("n", "2025-12-31")], D0), "failed");

  let s = days(start(), 2);
  assert.equal(view(s), "2/3 c0");
  s = { ...s, tasks: [normal("n")] };
  s = nextDay(s);
  assert.equal(view(s), "0/3 c0");

  assert.equal(nextDay({ ...days(start(), 2), tasks: [] }).streak.length, 0);
});

test("several days without opening the app: each day is evaluated and missed days reset", () => {
  let s = days(start(), 4);
  assert.equal(s.streak.length, 4);
  s = completeToday(s);
  s = rollover(s, addDays(s.streak.lastDay, 4));
  assert.equal(s.streak.length, 0);
  assert.equal(s.streak.best, 5);
  assert.equal(s.streak.completedDays, 5);
  assert.equal(view(s), "0/3 c0");

  s = start([per("a", null, [1]), normal("n", D0)]);
  s = rollover(s, addDays(D0, 3));
  assert.equal(s.streak.length, 0);
  assert.equal(s.streak.completedDays, 1);
  assert.equal(s.streak.lastDay, addDays(D0, 3));
});

test("periodic on specific weekdays: only the days it applies require completion", () => {
  let s = start([per("a", null, [4, 5])]);
  s = nextDay(completeToday(s));
  s = nextDay(completeToday(s));
  assert.equal(s.streak.length, 2);
  s = { ...s, tasks: [...s.tasks, normal("n", s.streak.lastDay)] };
  s = nextDay(s);
  assert.equal(s.streak.length, 3);
  assert.deepEqual(
    s.tasks.map((t) => t.id),
    ["a"],
  );
});

test("every X days: fixed calendar; if skipped, the day resets and it returns on the next due day", () => {
  let s = start([every("e", 3, D0), normal("n")]);
  s = nextDay(completeToday(s));
  assert.equal(s.streak.length, 1);
  s = { ...s, tasks: s.tasks.map((t) => (t.id === "n" ? { ...t, doneOn: s.streak.lastDay } : t)) };
  s = nextDay(s);
  assert.equal(s.streak.length, 2);
  assert.deepEqual(s.tasks.map((t) => t.id), ["e"]);
  s = { ...s, tasks: [...s.tasks, normal("m", s.streak.lastDay)] };
  s = nextDay(s);
  assert.equal(s.streak.length, 3);
  s = nextDay(s);
  assert.equal(s.streak.length, 0);
  s = rollover(s, addDays(D0, 6));
  assert.equal(s.streak.lastDay, addDays(D0, 6));
  assert.equal(dayStatus(s.tasks, s.streak.lastDay), "failed");
});

test("stats: current resets on failure, best and totals remain", () => {
  let s = days(start(), 12);
  assert.deepEqual(stats(s), { atual: [12, 1], melhor: [12, 1], total: 1, dias: 12 });

  s = nextDay(s);
  assert.deepEqual(stats(s), { atual: [0, 0], melhor: [12, 1], total: 1, dias: 12 });

  s = days(s, 10);
  assert.deepEqual(stats(s), { atual: [10, 1], melhor: [12, 1], total: 2, dias: 22 });

  s = completeToday(s);
  assert.deepEqual(stats(s), { atual: [11, 1], melhor: [12, 1], total: 2, dias: 23 });
  s = days(s, 7);
  assert.deepEqual(stats(s), { atual: [17, 2], melhor: [17, 2], total: 3, dias: 29 });
});

test("rollover removes normal and scheduled tasks completed on previous days", () => {
  let s = start([
    per("a", D0),
    normal("n1"),
    normal("n2", D0),
    sched("s1", D0, D0),
    sched("s2", addDays(D0, 5)),
  ]);
  assert.equal(rollover(s, D0), s);
  s = nextDay(s);
  assert.deepEqual(
    s.tasks.map((t) => t.id),
    ["a", "n1", "s2"],
  );
});

test("streak: the first 3 days are the first target and count toward the first 7-day cycle", () => {
  let s = start();
  const seen: string[] = [view(s)];
  for (let day = 0; day < 12; day++) {
    s = completeToday(s);
    seen.push(view(s));
    s = nextDay(s);
    seen.push(view(s));
  }
  assert.deepEqual(seen, [
    "0/3 c0",
    "1/3 c0", "1/3 c0",
    "2/3 c0", "2/3 c0",
    "3/3 c0", "3/7 c0",
    "4/7 c0", "4/7 c0",
    "5/7 c0", "5/7 c0",
    "6/7 c0", "6/7 c0",
    "7/7 c1", "0/7 c1",
    "1/7 c1", "1/7 c1",
    "2/7 c1", "2/7 c1",
    "3/7 c1", "3/7 c1",
    "4/7 c1", "4/7 c1",
    "5/7 c1", "5/7 c1",
  ]);
});

test("cycles close at multiples of 7 and repeat indefinitely", () => {
  assert.deepEqual([7, 14, 21].map(completesCycle), [true, true, true]);
  assert.deepEqual([0, 3, 10, 13].map(completesCycle), [false, false, false, false]);
  assert.deepEqual([0, 6, 7, 13, 14, 24].map(cyclesIn), [0, 0, 1, 1, 2, 3]);
  const s = days(start(), 7 * 3);
  assert.equal(view(s), "0/7 c3");
});

test("an incomplete day resets the streak but keeps the cycle total", () => {
  let s = days(start(), 12);
  assert.equal(view(s), "5/7 c1");
  s = nextDay(s);
  assert.equal(view(s), "0/3 c1");
});

test("partial completion counts as a failure", () => {
  let s = start([per("a"), per("b")]);
  s = nextDay(completeToday(s));
  s = { ...s, tasks: [per("a", s.streak.lastDay), per("b")] };
  s = nextDay(s);
  assert.equal(view(s), "0/3 c0");
});

test("checking and unchecking today changes the preview", () => {
  let s = start();
  s = completeToday(s);
  assert.equal(view(s), "1/3 c0");
  s = { ...s, tasks: [per("a")] };
  assert.equal(view(s), "0/3 c0");
});

test("rollover on the same (or an earlier) day changes nothing", () => {
  const s = completeToday(start());
  assert.equal(rollover(s, D0), s);
  assert.equal(rollover(s, "2025-12-31"), s);
});

test("rollover records each closed day in history, with the completion count and whether it counted", () => {
  let s = start([per("a"), normal("n")]);
  s = {
    ...completeToday(s),
    completions: [
      { taskId: "a", goalId: null, day: D0, once: false },
      { taskId: "n", goalId: null, day: D0, once: true },
      { taskId: "x", goalId: null, day: addDays(D0, -1), once: true },
    ],
  };
  s = rollover(s, addDays(D0, 3));
  assert.deepEqual(s.history, [
    { day: D0, count: 2, done: true },
    { day: addDays(D0, 1), count: 0, done: false },
    { day: addDays(D0, 2), count: 0, done: false },
  ]);
  s = rollover(s, addDays(D0, 4));
  assert.deepEqual(s.history.map((h) => h.day), [D0, addDays(D0, 1), addDays(D0, 2), addDays(D0, 3)]);
  assert.equal(rollover(s, addDays(D0, 4)).history, s.history);
});

test("a periodic priority task that has not started yet does not decide the day", () => {
  const future: Task = { ...per("f"), type: "periodic", weekdays: ALL_WEEKDAYS, start: addDays(D0, 1) };
  assert.equal(dayStatus([future, normal("n", D0)], D0), "done");
  assert.equal(dayStatus([future, normal("n", addDays(D0, 1))], addDays(D0, 1)), "failed");
});
