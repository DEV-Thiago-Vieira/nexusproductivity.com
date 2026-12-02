import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState } from "../../shared/lib/storage.ts";
import type { AppState } from "../../shared/lib/types.ts";
import { BACKUP_MAX_BYTES, backupFileName, createBackup, parseBackup } from "./backup.ts";

const TODAY = "2026-12-01";
const ID = "11111111-1111-4111-8111-111111111111";

const sample: AppState = {
  ...initialState(TODAY),
  tasks: [{ id: ID, text: "Ler", priority: true, type: "normal", doneOn: null, goalId: null, linkedOn: null }],
};

test("the backup carries the app, the format version, the date and the state", () => {
  const backup = JSON.parse(createBackup(sample, new Date("2026-12-01T15:00:00.000Z")));
  assert.deepEqual(backup, { app: "nexus", format: 1, exportedAt: "2026-12-01T15:00:00.000Z", state: sample });
});

test("the file name uses today's date", () => {
  assert.equal(backupFileName(TODAY), "nexus-backup-2026-12-01.json");
});

test("an exported backup comes back unchanged when imported", () => {
  const result = parseBackup(createBackup(sample, new Date()), TODAY);
  assert.ok("state" in result);
  assert.deepEqual(result.state, sample);
  assert.deepEqual(result.summary, { tasks: 1, goals: 0 });
});

test("files that are not Nexus backups are rejected", () => {
  for (const text of ["", "{", "[]", "null", JSON.stringify({ app: "outro", format: 1, state: sample }), JSON.stringify({ app: "nexus", format: 99, state: sample })]) {
    assert.deepEqual(parseBackup(text, TODAY), { error: "invalid" }, text.slice(0, 40));
  }
});

test("a corrupted state inside the backup is rejected", () => {
  const broken = JSON.stringify({ app: "nexus", format: 1, state: { tasks: "x" } });
  assert.deepEqual(parseBackup(broken, TODAY), { error: "invalid" });
});

test("files that are too large are rejected before reading", () => {
  assert.deepEqual(parseBackup("x".repeat(BACKUP_MAX_BYTES + 1), TODAY), { error: "tooLarge" });
});

test("old ids that are not UUIDs are converted on import", () => {
  const old = { ...sample, tasks: [{ ...sample.tasks[0], id: "abc123" }] };
  const result = parseBackup(JSON.stringify({ app: "nexus", format: 1, exportedAt: "x", state: old }), TODAY);
  assert.ok("state" in result);
  assert.match(result.state.tasks[0].id, /^[0-9a-f-]{36}$/);
});
