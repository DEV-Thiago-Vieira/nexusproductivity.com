import { test } from "node:test";
import assert from "node:assert/strict";
import { reclaimDelivery, toDbDateTime } from "./push-sql.ts";

const key = {
  subscriptionId: "aaaaaaaa-0000-4000-8000-000000000000",
  taskId: "11111111-1111-4111-8111-111111111111",
  day: "2026-11-30",
  time: "08:00",
};

test("toDbDateTime: instant in UTC in DATETIME(3) format", () => {
  assert.equal(toDbDateTime(new Date("2026-11-30T11:02:03.456Z")), "2026-11-30 11:02:03.456");
});

test("reclaimDelivery: a single conditional UPDATE, parameters only", () => {
  const query = reclaimDelivery(key, new Date("2026-11-30T11:02:00.000Z"), new Date("2026-11-30T11:00:00.000Z"));
  assert.equal(
    query.sql.replace(/\s+/g, " ").trim(),
    "UPDATE `push_deliveries` SET `claimed_at` = ? WHERE `subscription_id` = ? AND `task_id` = ? AND `day` = ? AND `time` = ? AND `sent_at` IS NULL AND `claimed_at` < ?",
  );
  assert.deepEqual(query.values, ["2026-11-30 11:02:00.000", key.subscriptionId, key.taskId, key.day, key.time, "2026-11-30 11:00:00.000"]);
});

test("reclaimDelivery: hostile values stay in the parameters, never in the SQL", () => {
  const query = reclaimDelivery({ ...key, taskId: "x' OR 1=1 --" }, new Date(0), new Date(0));
  assert.doesNotMatch(query.sql, /OR 1=1/);
  assert.ok(query.values.includes("x' OR 1=1 --"));
});
