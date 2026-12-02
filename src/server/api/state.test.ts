import { test } from "node:test";
import assert from "node:assert/strict";
import type { AppState } from "../../shared/lib/types.ts";
import { createStateHandlers, type StateRepo } from "./state.ts";
import { clone, ID, STATE } from "./fixtures.ts";

const A = "aaaaaaaa-0000-4000-8000-000000000000";
const B = "bbbbbbbb-0000-4000-8000-000000000000";

function memoryRepo(): StateRepo & { data: Map<string, { state: AppState | null; revision: number }> } {
  const data = new Map<string, { state: AppState | null; revision: number }>([
    [A, { state: null, revision: 0 }],
    [B, { state: { ...clone(STATE), showDone: true }, revision: 5 }],
  ]);
  return {
    data,
    load: async (userId) => {
      const entry = data.get(userId);
      return entry ? clone(entry) : null;
    },
    save: async (userId, state, baseRevision) => {
      const entry = data.get(userId);
      if (!entry || entry.revision !== baseRevision) return null;
      data.set(userId, { state: clone(state), revision: baseRevision + 1 });
      return baseRevision + 1;
    },
  };
}

function setup(userId: string | null) {
  const repo = memoryRepo();
  const handlers = createStateHandlers({ getUserId: async () => userId, repo });
  const put = (body: unknown) =>
    handlers.PUT(new Request("http://localhost/api/state", { method: "PUT", body: typeof body === "string" ? body : JSON.stringify(body) }));
  return { repo, GET: handlers.GET, put };
}

test("no session: 401 on read and write, nothing changes", async () => {
  const { repo, GET, put } = setup(null);
  assert.equal((await GET()).status, 401);
  assert.equal((await put({ state: STATE, baseRevision: 0 })).status, 401);
  assert.equal(repo.data.get(A)?.revision, 0);
});

test("a user whose account no longer exists gets 401", async () => {
  const { GET, put } = setup("cccccccc-0000-4000-8000-000000000000");
  assert.equal((await GET()).status, 401);
  assert.equal((await put({ state: STATE, baseRevision: 0 })).status, 401);
});

test("a user who never sent data gets a null state and revision 0", async () => {
  const res = await setup(A).GET();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(await res.json(), { state: null, revision: 0 });
});

test("each user reads only their own data", async () => {
  const res = await setup(B).GET();
  assert.deepEqual(await res.json(), { state: { ...STATE, showDone: true }, revision: 5 });
});

test("a write with the current revision replaces the state and bumps the revision", async () => {
  const { repo, GET, put } = setup(A);
  const res = await put({ state: STATE, baseRevision: 0 });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { revision: 1 });
  assert.deepEqual(await (await GET()).json(), { state: STATE, revision: 1 });
  assert.equal(repo.data.get(B)?.revision, 5);
});

test("stale revision: 409 with the server's state and revision", async () => {
  const { repo, put } = setup(B);
  const res = await put({ state: STATE, baseRevision: 4 });
  assert.equal(res.status, 409);
  assert.deepEqual(await res.json(), { state: { ...STATE, showDone: true }, revision: 5 });
  assert.equal(repo.data.get(B)?.state?.showDone, true);
});

test("user A cannot overwrite B, even with B's id in the body", async () => {
  const { repo, put } = setup(A);
  const res = await put({ userId: B, state: { ...STATE, showDone: true }, baseRevision: 5 });
  assert.equal(res.status, 409);
  assert.deepEqual(await res.json(), { state: null, revision: 0 });
  assert.equal(repo.data.get(B)?.revision, 5);
  assert.equal(repo.data.get(A)?.revision, 0);
});

test("an invalid body returns 400 without saving", async () => {
  const { repo, put } = setup(A);
  const bad = clone(STATE);
  bad.tasks[0].id = "t1";
  for (const body of ["{", { state: STATE }, { state: { tasks: "x" }, baseRevision: 0 }, { state: bad, baseRevision: 0 }]) {
    const res = await put(body);
    assert.equal(res.status, 400, JSON.stringify(body).slice(0, 80));
    assert.equal(typeof (await res.json()).error, "string");
  }
  assert.equal(repo.data.get(A)?.revision, 0);
});

test("a body that is too large returns 413", async () => {
  const { put } = setup(A);
  const huge = { state: { ...STATE, tasks: [{ ...STATE.tasks[3], id: ID.n, text: "x".repeat(5_000_000) }] }, baseRevision: 0 };
  assert.equal((await put(huge)).status, 413);
});
