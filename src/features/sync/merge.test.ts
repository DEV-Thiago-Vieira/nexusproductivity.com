import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState } from "../../shared/lib/storage.ts";
import type { AppState, Completion, Goal, Task } from "../../shared/lib/types.ts";
import { mergeStates, sameValue } from "./merge.ts";

const TODAY = "2026-12-01";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const task = (n: number, text = `tarefa ${n}`, extra: Partial<Task> = {}): Task =>
  ({ id: id(n), text, priority: false, type: "normal", doneOn: null, goalId: null, linkedOn: null, ...extra }) as Task;

const goal = (n: number, title = `objetivo ${n}`, extra: Partial<Goal> = {}): Goal => ({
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

test("sameValue ignora a ordem das chaves", () => {
  assert.equal(sameValue({ a: 1, b: [1, { c: 2, d: 3 }] }, { b: [1, { d: 3, c: 2 }], a: 1 }), true);
  assert.equal(sameValue({ a: 1 }, { a: 2 }), false);
  assert.equal(sameValue([1, 2], [2, 1]), false);
});

test("o que foi criado offline no PC e no celular fica dos dois lados", () => {
  const base = state({ tasks: [task(1)] });
  const local = state({ tasks: [task(1), task(2, "do PC")] });
  const server = state({ tasks: [task(1), task(3, "do celular")] });
  const { state: merged, conflicts } = mergeStates(base, local, server, TODAY);
  assert.deepEqual(texts(merged), ["tarefa 1", "do celular", "do PC"]);
  assert.equal(conflicts, 0);
});

test("edição de um lado só vale sem conflito", () => {
  const base = state({ tasks: [task(1), task(2)] });
  const local = state({ tasks: [task(1, "editada no PC"), task(2)] });
  const server = state({ tasks: [task(1), task(2, "editada no celular")] });
  const { state: merged, conflicts } = mergeStates(base, local, server, TODAY);
  assert.deepEqual(texts(merged), ["editada no PC", "editada no celular"]);
  assert.equal(conflicts, 0);
});

test("a mesma tarefa editada nos dois aparelhos é divergência: fica a da conta e conta o conflito", () => {
  const base = state({ tasks: [task(1)] });
  const local = state({ tasks: [task(1, "PC")] });
  const server = state({ tasks: [task(1, "celular")] });
  const { state: merged, conflicts } = mergeStates(base, local, server, TODAY);
  assert.deepEqual(texts(merged), ["celular"]);
  assert.equal(conflicts, 1);
});

test("a mesma mudança feita nos dois lados não é conflito", () => {
  const base = state({ tasks: [task(1)] });
  const both = state({ tasks: [task(1, "igual")] });
  assert.equal(mergeStates(base, both, both, TODAY).conflicts, 0);
});

test("apagar de um lado apaga; apagar de um e editar do outro mantém a editada e conta divergência", () => {
  const base = state({ tasks: [task(1), task(2)] });
  const local = state({ tasks: [task(2, "editada no PC")] });
  const server = state({ tasks: [task(1)] });
  const { state: merged, conflicts } = mergeStates(base, local, server, TODAY);
  assert.deepEqual(texts(merged), ["editada no PC"]);
  assert.equal(conflicts, 1);

  const edited = state({ tasks: [task(1, "editada no celular"), task(2)] });
  const removed = state({ tasks: [task(2)] });
  const result = mergeStates(base, removed, edited, TODAY);
  assert.deepEqual(texts(result.state), ["editada no celular", "tarefa 2"]);
  assert.equal(result.conflicts, 1);
});

test("conclusões dos dois lados são somadas, e desmarcar de um lado remove", () => {
  const base = state({ tasks: [task(1), task(2)], completions: [done(1, "2026-11-29")] });
  const local = state({ tasks: [task(1), task(2)], completions: [done(1, "2026-11-29"), done(1, "2026-11-30")] });
  const server = state({ tasks: [task(1), task(2)], completions: [done(2, "2026-11-30")] });
  const { state: merged } = mergeStates(base, local, server, TODAY);
  assert.deepEqual(
    merged.completions.map((c) => `${c.day} ${c.taskId.slice(-1)}`),
    ["2026-11-30 1", "2026-11-30 2"],
  );
});

test("objetivos também são mesclados, e só um fica em destaque", () => {
  const base = state({ goals: [goal(1)] });
  const local = state({ goals: [goal(1, "objetivo 1", { featured: true }), goal(2, "novo PC", { featured: true })] });
  const server = state({ goals: [goal(1), goal(3, "novo celular")] });
  const { state: merged, conflicts } = mergeStates(base, local, server, TODAY);
  assert.deepEqual(
    merged.goals.map((g) => g.title),
    ["objetivo 1", "novo celular", "novo PC"],
  );
  assert.equal(merged.goals.filter((g) => g.featured).length, 1);
  assert.equal(conflicts, 0);
});

test("a ordem vem do aparelho que reordenou", () => {
  const base = state({ tasks: [task(1), task(2), task(3)] });
  const local = state({ tasks: [task(3), task(1), task(2)] });
  const server = state({ tasks: [task(1), task(2), task(3, "editada")] });
  assert.deepEqual(texts(mergeStates(base, local, server, TODAY).state), ["editada", "tarefa 1", "tarefa 2"]);
});

test("histórico e sequência ficam com o lado mais adiantado", () => {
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

test("sem base conhecida, junta os dois lados e a conta vence nas divergências", () => {
  const local = state({ tasks: [task(1, "PC"), task(2)] });
  const server = state({ tasks: [task(1, "celular"), task(3)] });
  const { state: merged, conflicts } = mergeStates(null, local, server, TODAY);
  assert.deepEqual(texts(merged), ["celular", "tarefa 3", "tarefa 2"]);
  assert.equal(conflicts, 1);
});

test("tarefa ligada a um objetivo apagado perde o vínculo", () => {
  const base = state({ goals: [goal(1)], tasks: [task(1)] });
  const local = state({ goals: [goal(1)], tasks: [task(1, "tarefa 1", { goalId: id(101), linkedOn: "2026-11-30" })] });
  const server = state({ goals: [], tasks: [task(1)] });
  const { state: merged } = mergeStates(base, local, server, TODAY);
  assert.equal(merged.tasks[0].goalId, null);
});
