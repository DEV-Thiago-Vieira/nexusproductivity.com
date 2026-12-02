import { test } from "node:test";
import assert from "node:assert/strict";
import { watchReconnect } from "./session-recovery.ts";

test("watchReconnect fetches the session again when the connection returns and the session is missing", async () => {
  const target = new EventTarget();
  let calls = 0;
  const stop = watchReconnect(target, "unauthenticated", async () => void calls++);
  target.dispatchEvent(new Event("online"));
  target.dispatchEvent(new Event("online"));
  assert.equal(calls, 2);
  stop();
  target.dispatchEvent(new Event("online"));
  assert.equal(calls, 2);
});

test("watchReconnect does nothing with an active or loading session", () => {
  const target = new EventTarget();
  let calls = 0;
  for (const status of ["authenticated", "loading"]) {
    const stop = watchReconnect(target, status, async () => void calls++);
    target.dispatchEvent(new Event("online"));
    stop();
  }
  assert.equal(calls, 0);
});

test("watchReconnect swallows retry failures", async () => {
  const target = new EventTarget();
  let failed = false;
  const stop = watchReconnect(target, "unauthenticated", () => {
    failed = true;
    return Promise.reject(new Error("offline"));
  });
  target.dispatchEvent(new Event("online"));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(failed, true);
  stop();
});
