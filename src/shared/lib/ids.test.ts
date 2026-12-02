import { test } from "node:test";
import assert from "node:assert/strict";
import { isUuid, newId, remapIds } from "./ids.ts";
import { initialState } from "./storage.ts";
import type { AppState, Goal, Task } from "./types.ts";

const TODAY = "2026-12-01";
const U1 = "0b6f8f9e-2f4c-4d7a-9c1e-1a2b3c4d5e6f";

const task = (id: string, over: Partial<Task> = {}): Task =>
  ({ id, text: id, priority: false, type: "normal", doneOn: null, goalId: null, linkedOn: null, ...over }) as Task;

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

const counter = () => {
  let n = 0;
  return () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;
};

test("isUuid recognizes only UUIDs", () => {
  assert.equal(isUuid(U1), true);
  assert.equal(isUuid(U1.toUpperCase()), false);
  assert.equal(isUuid(123), false);
  assert.equal(isUuid("mfx1abc"), false);
  assert.equal(isUuid(""), false);
  assert.equal(isUuid(`${U1}0`), false);
});

test("newId generates distinct UUIDs", () => {
  const a = newId();
  const b = newId();
  assert.equal(isUuid(a), true);
  assert.notEqual(a, b);
});

test("remapIds replaces old ids with UUIDs, keeping every reference", () => {
  const state: AppState = {
    ...initialState(TODAY),
    tasks: [task("t1", { goalId: "g1", linkedOn: "2026-11-02" }), task(U1)],
    goals: [
      goal("g1"),
      goal("g2", { closed: { on: "2026-11-20", state: "done", progress: { done: 1, total: 1 }, taskIds: ["t1", "gone"] } }),
    ],
    completions: [
      { taskId: "t1", goalId: "g1", day: "2026-11-03", once: false },
      { taskId: "gone", goalId: "g2", day: "2026-11-04", once: true },
      { taskId: U1, goalId: null, day: "2026-11-05", once: true },
    ],
  };

  const out = remapIds(state, counter());
  const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

  assert.deepEqual(
    out.tasks.map((t) => [t.id, t.goalId]),
    [
      [id(1), id(2)],
      [U1, null],
    ],
  );
  assert.deepEqual(out.goals.map((g) => g.id), [id(2), id(3)]);
  assert.deepEqual(out.goals[1].closed?.taskIds, [id(1), id(4)]);
  assert.deepEqual(
    out.completions.map((c) => [c.taskId, c.goalId]),
    [
      [id(1), id(2)],
      [id(4), id(3)],
      [U1, null],
    ],
  );
  assert.equal(out.tasks[0].linkedOn, "2026-11-02");
});

test("remapIds returns the same object when everything is already a UUID", () => {
  const state: AppState = { ...initialState(TODAY), tasks: [task(U1)] };
  assert.equal(remapIds(state, counter()), state);
});

test("remapIds treats tasks and goals as separate id spaces", () => {
  const state: AppState = { ...initialState(TODAY), tasks: [task("x", { goalId: "x" })], goals: [goal("x")] };
  const out = remapIds(state, counter());
  assert.notEqual(out.tasks[0].id, out.goals[0].id);
  assert.equal(out.tasks[0].goalId, out.goals[0].id);
});
