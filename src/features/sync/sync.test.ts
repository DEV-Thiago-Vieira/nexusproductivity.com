import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState } from "../../shared/lib/storage.ts";
import { hasMeaningfulData, parseServerState, parseSyncMeta, resolvePull, summarize, type SyncMeta } from "./sync.ts";
import type { AppState, Task } from "../../shared/lib/types.ts";

const TODAY = "2026-12-01";
const USER = "0b6f8f9e-2f4c-4d7a-9c1e-1a2b3c4d5e6f";
const OTHER = "1c7a9a0f-3a5d-4e8b-8d2f-2b3c4d5e6f70";

const task = (id: string): Task =>
  ({ id, text: id, priority: false, type: "normal", doneOn: null, goalId: null, linkedOn: null }) as Task;

const empty = initialState(TODAY);
const withTasks: AppState = { ...empty, tasks: [task("a")] };
const meta = (over: Partial<SyncMeta> = {}): SyncMeta => ({ userId: USER, revision: 3, dirty: false, ...over });

test("parseSyncMeta aceita apenas metadados válidos", () => {
  assert.deepEqual(parseSyncMeta(JSON.stringify(meta())), meta());
  assert.equal(parseSyncMeta(null), null);
  assert.equal(parseSyncMeta("{"), null);
  assert.equal(parseSyncMeta("[]"), null);
  assert.equal(parseSyncMeta(JSON.stringify({ ...meta(), userId: "" })), null);
  assert.equal(parseSyncMeta(JSON.stringify({ ...meta(), revision: -1 })), null);
  assert.equal(parseSyncMeta(JSON.stringify({ ...meta(), revision: 1.5 })), null);
  assert.equal(parseSyncMeta(JSON.stringify({ ...meta(), dirty: "sim" })), null);
});

test("hasMeaningfulData ignora um estado vazio", () => {
  assert.equal(hasMeaningfulData(empty), false);
  assert.equal(hasMeaningfulData({ ...empty, showDone: false }), false);
  assert.equal(hasMeaningfulData(withTasks), true);
  assert.equal(hasMeaningfulData({ ...empty, streak: { ...empty.streak, completedDays: 2 } }), true);
  assert.equal(hasMeaningfulData({ ...empty, history: [{ day: "2026-11-30", count: 1, done: true }] }), true);
});

test("summarize conta tarefas e objetivos", () => {
  assert.deepEqual(summarize(withTasks), { tasks: 1, goals: 0 });
});

test("parseServerState valida a resposta do servidor", () => {
  assert.deepEqual(parseServerState({ state: null, revision: 0 }, TODAY), { state: null, revision: 0 });
  const parsed = parseServerState({ state: withTasks, revision: 4 }, TODAY);
  assert.equal(parsed?.revision, 4);
  assert.equal(parsed?.state?.tasks[0].id, "a");
  assert.equal(parseServerState({ state: withTasks, revision: -2 }, TODAY), null);
  assert.equal(parseServerState({ state: "x", revision: 1 }, TODAY), null);
  assert.equal(parseServerState({ state: { tasks: "x" }, revision: 1 }, TODAY), null);
  assert.equal(parseServerState({ revision: 1 }, TODAY), null);
  assert.equal(parseServerState(null, TODAY), null);
});

test("conta sem dados no servidor: envia o estado local com revisão 0", () => {
  const server = { state: null, revision: 0 };
  assert.deepEqual(resolvePull({ meta: null, userId: USER, local: withTasks, server }), { type: "push", baseRevision: 0 });
  assert.deepEqual(resolvePull({ meta: meta(), userId: USER, local: withTasks, server }), { type: "push", baseRevision: 0 });
});

test("estado ilegível no servidor: envia sobre a revisão atual do servidor, sem provocar conflito", () => {
  const server = { state: null, revision: 7 };
  assert.deepEqual(resolvePull({ meta: meta(), userId: USER, local: withTasks, server }), { type: "push", baseRevision: 7 });
  assert.deepEqual(resolvePull({ meta: meta({ userId: OTHER }), userId: USER, local: withTasks, server }), {
    type: "reset",
    revision: 7,
  });
});

test("dados de outra conta neste aparelho nunca são enviados nem misturados", () => {
  const foreign = meta({ userId: OTHER, dirty: true });
  assert.deepEqual(resolvePull({ meta: foreign, userId: USER, local: withTasks, server: { state: null, revision: 0 } }), {
    type: "reset",
    revision: 0,
  });
  assert.deepEqual(resolvePull({ meta: foreign, userId: USER, local: withTasks, server: { state: empty, revision: 3 } }), {
    type: "adopt",
    notify: false,
  });
});

test("primeiro login com dados locais e dados na conta: pergunta", () => {
  const server = { state: withTasks, revision: 2 };
  assert.deepEqual(resolvePull({ meta: null, userId: USER, local: withTasks, server }), { type: "ask" });
});

test("primeiro login sem dados locais relevantes: adota a conta", () => {
  const server = { state: withTasks, revision: 2 };
  assert.deepEqual(resolvePull({ meta: null, userId: USER, local: empty, server }), { type: "adopt", notify: false });
});

test("primeiro login com conta vazia: envia os dados locais sobre a revisão atual", () => {
  const server = { state: empty, revision: 5 };
  assert.deepEqual(resolvePull({ meta: null, userId: USER, local: withTasks, server }), { type: "push", baseRevision: 5 });
});

test("mesma revisão: envia se há alterações pendentes, senão nada a fazer", () => {
  const server = { state: withTasks, revision: 3 };
  assert.deepEqual(resolvePull({ meta: meta({ dirty: true }), userId: USER, local: withTasks, server }), {
    type: "push",
    baseRevision: 3,
  });
  assert.deepEqual(resolvePull({ meta: meta(), userId: USER, local: withTasks, server }), { type: "none" });
});

test("servidor com revisão diferente e nada pendente aqui: adota e avisa", () => {
  const server = { state: withTasks, revision: 7 };
  assert.deepEqual(resolvePull({ meta: meta(), userId: USER, local: empty, server }), { type: "adopt", notify: true });
});

test("servidor com revisão diferente e alterações pendentes aqui: mescla em vez de descartar", () => {
  const server = { state: withTasks, revision: 7 };
  assert.deepEqual(resolvePull({ meta: meta({ dirty: true }), userId: USER, local: empty, server }), { type: "merge" });
});
