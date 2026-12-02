import { test } from "node:test";
import assert from "node:assert/strict";
import { markShown, parsePromptState, pickPrompt, type PromptState } from "./prompt.ts";

const empty: PromptState = { welcomed: false, milestones: [], lastShown: null };
const today = "2026-12-01";

test("the welcome shows once after creating the account", () => {
  assert.deepEqual(pickPrompt(empty, { justRegistered: true, streakDays: 0, today }), { kind: "welcome" });
  assert.equal(pickPrompt({ ...empty, welcomed: true }, { justRegistered: true, streakDays: 0, today }), null);
  assert.equal(pickPrompt(empty, { justRegistered: false, streakDays: 0, today }), null);
});

test("milestones at 7, 30, 100 and 365 days in a row, showing the highest reached", () => {
  assert.equal(pickPrompt(empty, { justRegistered: false, streakDays: 6, today }), null);
  assert.deepEqual(pickPrompt(empty, { justRegistered: false, streakDays: 7, today }), { kind: "streak", days: 7 });
  assert.deepEqual(pickPrompt(empty, { justRegistered: false, streakDays: 45, today }), { kind: "streak", days: 30 });
  assert.equal(pickPrompt({ ...empty, milestones: [30] }, { justRegistered: false, streakDays: 45, today }), null);
});

test("waits 14 days since the last prompt", () => {
  const recent = { ...empty, lastShown: "2026-11-20" };
  assert.equal(pickPrompt(recent, { justRegistered: false, streakDays: 7, today }), null);
  const old = { ...empty, lastShown: "2026-11-17" };
  assert.deepEqual(pickPrompt(old, { justRegistered: false, streakDays: 7, today }), { kind: "streak", days: 7 });
});

test("markShown records the prompt and lower milestones so they do not repeat", () => {
  assert.deepEqual(markShown(empty, { kind: "streak", days: 30 }, today), { welcomed: false, milestones: [7, 30], lastShown: today });
  assert.deepEqual(markShown(empty, { kind: "welcome" }, today), { welcomed: true, milestones: [], lastShown: today });
});

test("parsePromptState treats localStorage as untrusted", () => {
  assert.deepEqual(parsePromptState(null), empty);
  assert.deepEqual(parsePromptState("{x"), empty);
  assert.deepEqual(parsePromptState(JSON.stringify({ welcomed: "yes", milestones: [7, "a", 9], lastShown: "yesterday" })), {
    welcomed: false,
    milestones: [7],
    lastShown: null,
  });
  const valid = { welcomed: true, milestones: [7, 30], lastShown: "2026-11-01" };
  assert.deepEqual(parsePromptState(JSON.stringify(valid)), valid);
});
