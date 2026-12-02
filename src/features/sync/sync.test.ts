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

test("parseSyncMeta accepts only valid metadata", () => {
  assert.deepEqual(parseSyncMeta(JSON.stringify(meta())), meta());
  assert.equal(parseSyncMeta(null), null);
  assert.equal(parseSyncMeta("{"), null);
  assert.equal(parseSyncMeta("[]"), null);
  assert.equal(parseSyncMeta(JSON.stringify({ ...meta(), userId: "" })), null);
  assert.equal(parseSyncMeta(JSON.stringify({ ...meta(), revision: -1 })), null);
  assert.equal(parseSyncMeta(JSON.stringify({ ...meta(), revision: 1.5 })), null);
  assert.equal(parseSyncMeta(JSON.stringify({ ...meta(), dirty: "sim" })), null);
});

test("hasMeaningfulData ignores an empty state", () => {
  assert.equal(hasMeaningfulData(empty), false);
  assert.equal(hasMeaningfulData({ ...empty, showDone: false }), false);
  assert.equal(hasMeaningfulData(withTasks), true);
  assert.equal(hasMeaningfulData({ ...empty, streak: { ...empty.streak, completedDays: 2 } }), true);
  assert.equal(hasMeaningfulData({ ...empty, history: [{ day: "2026-11-30", count: 1, done: true }] }), true);
});

test("summarize counts tasks and goals", () => {
  assert.deepEqual(summarize(withTasks), { tasks: 1, goals: 0 });
});

test("parseServerState validates the server response", () => {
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

test("account without server data: sends the local state with revision 0", () => {
  const server = { state: null, revision: 0 };
  assert.deepEqual(resolvePull({ meta: null, userId: USER, local: withTasks, server }), { type: "push", baseRevision: 0 });
  assert.deepEqual(resolvePull({ meta: meta(), userId: USER, local: withTasks, server }), { type: "push", baseRevision: 0 });
});

test("unreadable server state: sends over the server's current revision without causing a conflict", () => {
  const server = { state: null, revision: 7 };
  assert.deepEqual(resolvePull({ meta: meta(), userId: USER, local: withTasks, server }), { type: "push", baseRevision: 7 });
  assert.deepEqual(resolvePull({ meta: meta({ userId: OTHER }), userId: USER, local: withTasks, server }), {
    type: "reset",
    revision: 7,
  });
});

test("data from another account on this device is never sent or mixed", () => {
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

test("first sign-in with local data and account data: asks", () => {
  const server = { state: withTasks, revision: 2 };
  assert.deepEqual(resolvePull({ meta: null, userId: USER, local: withTasks, server }), { type: "ask" });
});

test("first sign-in without meaningful local data: adopts the account", () => {
  const server = { state: withTasks, revision: 2 };
  assert.deepEqual(resolvePull({ meta: null, userId: USER, local: empty, server }), { type: "adopt", notify: false });
});

test("first sign-in with an empty account: sends the local data over the current revision", () => {
  const server = { state: empty, revision: 5 };
  assert.deepEqual(resolvePull({ meta: null, userId: USER, local: withTasks, server }), { type: "push", baseRevision: 5 });
});

test("same revision: sends pending changes, otherwise nothing to do", () => {
  const server = { state: withTasks, revision: 3 };
  assert.deepEqual(resolvePull({ meta: meta({ dirty: true }), userId: USER, local: withTasks, server }), {
    type: "push",
    baseRevision: 3,
  });
  assert.deepEqual(resolvePull({ meta: meta(), userId: USER, local: withTasks, server }), { type: "none" });
});

test("server at a different revision and nothing pending here: adopts and notifies", () => {
  const server = { state: withTasks, revision: 7 };
  assert.deepEqual(resolvePull({ meta: meta(), userId: USER, local: empty, server }), { type: "adopt", notify: true });
});

test("server at a different revision with pending changes here: merges instead of discarding", () => {
  const server = { state: withTasks, revision: 7 };
  assert.deepEqual(resolvePull({ meta: meta({ dirty: true }), userId: USER, local: empty, server }), { type: "merge" });
});
