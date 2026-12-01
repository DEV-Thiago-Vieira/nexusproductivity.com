import { test } from "node:test";
import assert from "node:assert/strict";
import { markShown, parsePromptState, pickPrompt, type PromptState } from "./prompt.ts";

const empty: PromptState = { welcomed: false, milestones: [], lastShown: null };
const today = "2026-12-01";

test("boas-vindas aparecem uma vez depois de criar a conta", () => {
  assert.deepEqual(pickPrompt(empty, { justRegistered: true, streakDays: 0, today }), { kind: "welcome" });
  assert.equal(pickPrompt({ ...empty, welcomed: true }, { justRegistered: true, streakDays: 0, today }), null);
  assert.equal(pickPrompt(empty, { justRegistered: false, streakDays: 0, today }), null);
});

test("marcos de 7, 30, 100 e 365 dias seguidos, mostrando o maior alcançado", () => {
  assert.equal(pickPrompt(empty, { justRegistered: false, streakDays: 6, today }), null);
  assert.deepEqual(pickPrompt(empty, { justRegistered: false, streakDays: 7, today }), { kind: "streak", days: 7 });
  assert.deepEqual(pickPrompt(empty, { justRegistered: false, streakDays: 45, today }), { kind: "streak", days: 30 });
  assert.equal(pickPrompt({ ...empty, milestones: [30] }, { justRegistered: false, streakDays: 45, today }), null);
});

test("espera 14 dias desde o último convite", () => {
  const recent = { ...empty, lastShown: "2026-11-20" };
  assert.equal(pickPrompt(recent, { justRegistered: false, streakDays: 7, today }), null);
  const old = { ...empty, lastShown: "2026-11-17" };
  assert.deepEqual(pickPrompt(old, { justRegistered: false, streakDays: 7, today }), { kind: "streak", days: 7 });
});

test("markShown grava o convite e os marcos menores, para não repetir", () => {
  assert.deepEqual(markShown(empty, { kind: "streak", days: 30 }, today), { welcomed: false, milestones: [7, 30], lastShown: today });
  assert.deepEqual(markShown(empty, { kind: "welcome" }, today), { welcomed: true, milestones: [], lastShown: today });
});

test("parsePromptState trata o localStorage como não confiável", () => {
  assert.deepEqual(parsePromptState(null), empty);
  assert.deepEqual(parsePromptState("{x"), empty);
  assert.deepEqual(parsePromptState(JSON.stringify({ welcomed: "sim", milestones: [7, "a", 9], lastShown: "ontem" })), {
    welcomed: false,
    milestones: [7],
    lastShown: null,
  });
  const valid = { welcomed: true, milestones: [7, 30], lastShown: "2026-11-01" };
  assert.deepEqual(parsePromptState(JSON.stringify(valid)), valid);
});
