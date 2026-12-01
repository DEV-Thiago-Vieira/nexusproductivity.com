import { test } from "node:test";
import assert from "node:assert/strict";
import { isUuid } from "../../shared/lib/ids.ts";
import { LIMITS, parseSyncPayload } from "./sync-payload.ts";
import { clone, ID, STATE, TODAY } from "./fixtures.ts";

test("isUuid: aceita só UUID minúsculo", () => {
  assert.equal(isUuid(ID.p), true);
  assert.equal(isUuid(crypto.randomUUID()), true);
  assert.equal(isUuid("aaaaaaaa-1111-4111-8111-111111111111".toUpperCase()), false);
  assert.equal(isUuid("abc"), false);
  assert.equal(isUuid(123), false);
});

test("payload válido devolve o estado e a revisão base", () => {
  assert.deepEqual(parseSyncPayload({ state: clone(STATE), baseRevision: 4 }, TODAY), { state: STATE, baseRevision: 4 });
});

const rejects = (mutate: (body: { state: Record<string, unknown>; baseRevision: unknown }) => void) => {
  const body = { state: clone(STATE) as unknown as Record<string, unknown>, baseRevision: 0 as unknown };
  mutate(body);
  const result = parseSyncPayload(body, TODAY);
  assert.ok("error" in result, JSON.stringify(result));
};

test("revisão base precisa ser inteiro não negativo", () => {
  for (const bad of [-1, 1.5, "1", null, undefined]) rejects((b) => (b.baseRevision = bad));
  assert.ok("error" in parseSyncPayload(null, TODAY));
  assert.ok("error" in parseSyncPayload({ baseRevision: 0 }, TODAY));
});

test("estado que não passa em validateState é rejeitado", () => {
  rejects((b) => (b.state.tasks = "x"));
  rejects((b) => delete b.state.streak);
});

type Rec = Record<string, unknown>;
const tasks = (b: { state: Rec }) => b.state.tasks as Rec[];
const goals = (b: { state: Rec }) => b.state.goals as Rec[];
const completions = (b: { state: Rec }) => b.state.completions as Rec[];

test("ids que não são UUID são rejeitados", () => {
  rejects((b) => (tasks(b)[0].id = "t1"));
  rejects((b) => (goals(b)[0].id = "g1"));
  rejects((b) => (completions(b)[0].taskId = "t1"));
  rejects((b) => (completions(b)[0].goalId = "g1"));
  rejects((b) => ((goals(b)[1].closed as Rec).taskIds = ["t1"]));
});

test("ids repetidos são rejeitados", () => {
  rejects((b) => (tasks(b)[1].id = ID.p));
  rejects((b) => (goals(b)[1].id = ID.g));
});

test("limites de tamanho", () => {
  rejects((b) => (tasks(b)[0].text = "x".repeat(LIMITS.text + 1)));
  rejects((b) => (goals(b)[0].title = "x".repeat(LIMITS.title + 1)));
  rejects((b) => (b.state.tasks = Array.from({ length: LIMITS.tasks + 1 }, () => ({ ...tasks(b)[3], id: crypto.randomUUID() }))));
  rejects((b) => (b.state.goals = Array.from({ length: LIMITS.goals + 1 }, () => ({ ...goals(b)[1], id: crypto.randomUUID() }))));
  rejects((b) => (b.state.completions = Array.from({ length: LIMITS.completions + 1 }, () => completions(b)[0])));
  rejects((b) => ((goals(b)[1].closed as Rec).taskIds = Array.from({ length: LIMITS.closureTaskIds + 1 }, () => ID.gone)));
});

test("números da sequência e do histórico precisam caber em inteiros do banco", () => {
  rejects((b) => ((b.state.streak as Rec).length = 1.5));
  rejects((b) => ((b.state.streak as Rec).totalCycles = -1));
  rejects((b) => ((b.state.streak as Rec).best = 2 ** 31));
  rejects((b) => ((b.state.history as Rec[])[0].count = 2 ** 31));
});

test("histórico é limitado pela quantidade de dias guardados", () => {
  const history = Array.from({ length: LIMITS.history + 1 }, (_, i) => ({
    day: new Date(Date.UTC(2000, 0, 1 + i)).toISOString().slice(0, 10),
    count: 0,
    done: false,
  }));
  const state = { ...clone(STATE), streak: { ...STATE.streak, lastDay: "2030-01-01" }, history };
  assert.ok("error" in parseSyncPayload({ state, baseRevision: 0 }, TODAY));
});
