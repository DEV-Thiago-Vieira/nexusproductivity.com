import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState } from "../../shared/lib/storage.ts";
import type { AppState, Completion, Goal, Task } from "../../shared/lib/types.ts";
import { mergeStates, sameValue } from "./merge.ts";

const TODAY = "2026-12-01";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const task = (n: number, text = `task ${n}`, extra: Partial<Task> = {}): Task =>
  ({ id: id(n), text, priority: false, type: "normal", doneOn: null, goalId: null, linkedOn: null, ...extra }) as Task;

const goal = (n: number, title = `goal ${n}`, extra: Partial<Goal> = {}): Goal => ({
  id: id(100 + n),
  title,
  start: "2026-11-01",
  end: "2026-12-31",
  featured: false,
  completedOn: null,
  reopenedOn: null,
  closed: null,
  ...extra,
});

const done = (n: number, day: string): Completion => ({ taskId: id(n), goalId: null, day, once: true });

const state = (patch: Partial<AppState> = {}): AppState => ({ ...initialState(TODAY), ...patch });

const texts = (s: AppState) => s.tasks.map((t) => t.text);

test("sameValue ignores key order", () => {
  assert.equal(sameValue({ a: 1, b: [1, { c: 2, d: 3 }] }, { b: [1, { d: 3, c: 2 }], a: 1 }), true);
  assert.equal(sameValue({ a: 1 }, { a: 2 }), false);
  assert.equal(sameValue([1, 2], [2, 1]), false);
});

test("items created offline on the computer and the phone are kept on both sides", () => {
  const base = state({ tasks: [task(1)] });
  const local = state({ tasks: [task(1), task(2, "from PC")] });
  const server = state({ tasks: [task(1), task(3, "from phone")] });
  const { state: merged, conflicts } = mergeStates(base, local, server, TODAY);
  assert.deepEqual(texts(merged), ["task 1", "from phone", "from PC"]);
  assert.equal(conflicts, 0);
});

test("an edit on one side applies without a conflict", () => {
  const base = state({ tasks: [task(1), task(2)] });
  const local = state({ tasks: [task(1, "edited on PC"), task(2)] });
  const server = state({ tasks: [task(1), task(2, "edited on phone")] });
  const { state: merged, conflicts } = mergeStates(base, local, server, TODAY);
  assert.deepEqual(texts(merged), ["edited on PC", "edited on phone"]);
  assert.equal(conflicts, 0);
});

test("the same task edited on both devices diverges: the account's version stays and the conflict is counted", () => {
  const base = state({ tasks: [task(1)] });
  const local = state({ tasks: [task(1, "PC")] });
  const server = state({ tasks: [task(1, "phone")] });
  const { state: merged, conflicts } = mergeStates(base, local, server, TODAY);
  assert.deepEqual(texts(merged), ["phone"]);
  assert.equal(conflicts, 1);
});

test("the same change made on both sides is not a conflict", () => {
  const base = state({ tasks: [task(1)] });
  const both = state({ tasks: [task(1, "igual")] });
  assert.equal(mergeStates(base, both, both, TODAY).conflicts, 0);
});

test("deleting on one side deletes; deleting on one and editing on the other keeps the edited one and counts a divergence", () => {
  const base = state({ tasks: [task(1), task(2)] });
  const local = state({ tasks: [task(2, "edited on PC")] });
  const server = state({ tasks: [task(1)] });
  const { state: merged, conflicts } = mergeStates(base, local, server, TODAY);
  assert.deepEqual(texts(merged), ["edited on PC"]);
  assert.equal(conflicts, 1);

  const edited = state({ tasks: [task(1, "edited on phone"), task(2)] });
  const removed = state({ tasks: [task(2)] });
  const result = mergeStates(base, removed, edited, TODAY);
  assert.deepEqual(texts(result.state), ["edited on phone", "task 2"]);
  assert.equal(result.conflicts, 1);
});

test("completions from both sides are combined, and unchecking on one side removes them", () => {
  const base = state({ tasks: [task(1), task(2)], completions: [done(1, "2026-11-29")] });
  const local = state({ tasks: [task(1), task(2)], completions: [done(1, "2026-11-29"), done(1, "2026-11-30")] });
  const server = state({ tasks: [task(1), task(2)], completions: [done(2, "2026-11-30")] });
  const { state: merged } = mergeStates(base, local, server, TODAY);
  assert.deepEqual(
    merged.completions.map((c) => `${c.day} ${c.taskId.slice(-1)}`),
    ["2026-11-30 1", "2026-11-30 2"],
  );
});

test("goals are merged too, and only one stays featured", () => {
  const base = state({ goals: [goal(1)] });
  const local = state({ goals: [goal(1, "goal 1", { featured: true }), goal(2, "new PC", { featured: true })] });
  const server = state({ goals: [goal(1), goal(3, "new phone")] });
  const { state: merged, conflicts } = mergeStates(base, local, server, TODAY);
  assert.deepEqual(
    merged.goals.map((g) => g.title),
    ["goal 1", "new phone", "new PC"],
  );
  assert.equal(merged.goals.filter((g) => g.featured).length, 1);
  assert.equal(conflicts, 0);
});

test("the order comes from the device that reordered", () => {
  const base = state({ tasks: [task(1), task(2), task(3)] });
  const local = state({ tasks: [task(3), task(1), task(2)] });
  const server = state({ tasks: [task(1), task(2), task(3, "edited")] });
  assert.deepEqual(texts(mergeStates(base, local, server, TODAY).state), ["edited", "task 1", "task 2"]);
});

test("history and streak keep the side that is further ahead", () => {
  const base = state({ history: [{ day: "2026-11-28", count: 1, done: true }] });
  const local = state({
    history: [...base.history, { day: "2026-11-29", count: 2, done: true }],
    streak: { length: 2, best: 2, totalCycles: 0, completedDays: 2, lastDay: "2026-11-30" },
  });
  const server = state({ history: base.history, streak: { length: 1, best: 1, totalCycles: 0, completedDays: 1, lastDay: "2026-11-29" } });
  const { state: merged } = mergeStates(base, local, server, TODAY);
  assert.deepEqual(
    merged.history.map((h) => h.day),
    ["2026-11-28", "2026-11-29"],
  );
  assert.equal(merged.streak.lastDay, "2026-11-30");
});

test("without a known base, both sides are combined and the account wins divergences", () => {
  const local = state({ tasks: [task(1, "PC"), task(2)] });
  const server = state({ tasks: [task(1, "phone"), task(3)] });
  const { state: merged, conflicts } = mergeStates(null, local, server, TODAY);
  assert.deepEqual(texts(merged), ["phone", "task 3", "task 2"]);
  assert.equal(conflicts, 1);
});

test("a task linked to a deleted goal loses the link", () => {
  const base = state({ goals: [goal(1)], tasks: [task(1)] });
  const local = state({ goals: [goal(1)], tasks: [task(1, "task 1", { goalId: id(101), linkedOn: "2026-11-30" })] });
  const server = state({ goals: [], tasks: [task(1)] });
  const { state: merged } = mergeStates(base, local, server, TODAY);
  assert.equal(merged.tasks[0].goalId, null);
});
