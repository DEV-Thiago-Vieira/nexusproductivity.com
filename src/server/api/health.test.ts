import { test } from "node:test";
import assert from "node:assert/strict";
import { createHealthHandler } from "./health.ts";

const NOW = new Date("2026-12-01T12:00:00.000Z");

function setup(ping: () => Promise<void>, env: Record<string, string | undefined> = { AUTH_SECRET: "s", AUTH_GOOGLE_ID: "g", AUTH_GOOGLE_SECRET: "x" }) {
  let clock = 0;
  return createHealthHandler({ pingDatabase: ping, version: "2.0.0", env, now: () => NOW, elapsed: () => (clock += 12), timeoutMs: 50 });
}

test("tudo funcionando: 200, status ok e latência do banco", async () => {
  const res = await setup(async () => {})();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(await res.json(), {
    status: "ok",
    version: "2.0.0",
    checkedAt: NOW.toISOString(),
    checks: { database: { ok: true, latencyMs: 12 }, auth: { ok: true, google: true } },
  });
});

test("banco fora do ar: 503 sem expor a mensagem de erro", async () => {
  const res = await setup(async () => {
    throw new Error("Access denied for user secret@host");
  })();
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.status, "down");
  assert.deepEqual(body.checks.database, { ok: false, latencyMs: null });
  assert.doesNotMatch(JSON.stringify(body), /secret|denied/);
});

test("banco lento demais conta como fora do ar", async () => {
  const res = await setup(() => new Promise(() => {}))();
  assert.equal(res.status, 503);
  assert.equal((await res.json()).checks.database.ok, false);
});

test("sem segredo de login: degradado; sem Google: login ok mas google false", async () => {
  const noSecret = await (await setup(async () => {}, {})()).json();
  assert.equal(noSecret.status, "degraded");
  assert.deepEqual(noSecret.checks.auth, { ok: false, google: false });

  const noGoogle = await (await setup(async () => {}, { AUTH_SECRET: "s" })()).json();
  assert.equal(noGoogle.status, "ok");
  assert.deepEqual(noGoogle.checks.auth, { ok: true, google: false });
});
