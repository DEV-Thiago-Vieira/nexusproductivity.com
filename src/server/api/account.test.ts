import { test } from "node:test";
import assert from "node:assert/strict";
import { ACCOUNT_DELETE_CONFIRMATION } from "../../shared/lib/account-confirmation.ts";
import { createAccountHandlers } from "./account.ts";

const A = "aaaaaaaa-0000-4000-8000-000000000000";
const B = "bbbbbbbb-0000-4000-8000-000000000000";

function setup(userId: string | null) {
  const users = new Set([A, B]);
  const names: Record<string, string> = {};
  const methods: Record<string, { password: boolean; google: boolean }> = {
    [A]: { password: true, google: false },
    [B]: { password: false, google: true },
  };
  const { DELETE, GET, PATCH, unlinkGoogle } = createAccountHandlers({
    getUserId: async () => userId,
    users: {
      remove: async (id) => users.delete(id),
      signInMethods: async (id) => (users.has(id) ? methods[id] : null),
      unlinkGoogle: async (id) => {
        methods[id] = { ...methods[id], google: false };
      },
      rename: async (id, name) => {
        if (!users.has(id)) return false;
        names[id] = name;
        return true;
      },
    },
  });
  const del = (body: unknown) =>
    DELETE(
      new Request("http://localhost/api/account", {
        method: "DELETE",
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
    );
  const patch = (body: unknown) =>
    PATCH(new Request("http://localhost/api/account", { method: "PATCH", body: typeof body === "string" ? body : JSON.stringify(body) }));
  return { users, methods, names, del, GET, patch, unlinkGoogle };
}

test("no session: 401 and nobody is deleted", async () => {
  const { users, del } = setup(null);
  assert.equal((await del({ confirm: ACCOUNT_DELETE_CONFIRMATION })).status, 401);
  assert.equal(users.size, 2);
});

test("requires the exact confirmation word", async () => {
  const { users, del } = setup(A);
  for (const body of [{}, { confirm: "excluir" }, { confirm: " EXCLUIR" }, "x"]) {
    assert.equal((await del(body)).status, 400);
  }
  assert.equal(users.size, 2);
});

test("deletes only the session's account, ignoring ids in the body", async () => {
  const { users, del } = setup(A);
  const res = await del({ confirm: ACCOUNT_DELETE_CONFIRMATION, userId: B });
  assert.equal(res.status, 204);
  assert.deepEqual([...users], [B]);
});

test("an account that no longer exists gets 401", async () => {
  const { del } = setup("cccccccc-0000-4000-8000-000000000000");
  assert.equal((await del({ confirm: ACCOUNT_DELETE_CONFIRMATION })).status, 401);
});

test("GET shows how the user's own account signs in, 401 without a session", async () => {
  assert.equal((await setup(null).GET()).status, 401);
  const res = await setup(A).GET();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(await res.json(), { password: true, google: false });
  assert.deepEqual(await (await setup(B).GET()).json(), { password: false, google: true });
});

test("GET for an account that no longer exists gets 401", async () => {
  assert.equal((await setup("cccccccc-0000-4000-8000-000000000000").GET()).status, 401);
});

test("disconnecting Google requires a session", async () => {
  assert.equal((await setup(null).unlinkGoogle()).status, 401);
  assert.equal((await setup("cccccccc-0000-4000-8000-000000000000").unlinkGoogle()).status, 401);
});

test("an account without a password cannot disconnect Google, to avoid losing access", async () => {
  const { methods, unlinkGoogle } = setup(B);
  const res = await unlinkGoogle();
  assert.equal(res.status, 409);
  assert.equal(methods[B].google, true);
});

test("an account with a password disconnects its own Google", async () => {
  const { methods, unlinkGoogle } = setup(A);
  methods[A] = { password: true, google: true };
  methods[B] = { password: true, google: true };
  assert.equal((await unlinkGoogle()).status, 204);
  assert.deepEqual(methods[A], { password: true, google: false });
  assert.equal(methods[B].google, true);
});

test("disconnecting when Google is not linked does nothing", async () => {
  assert.equal((await setup(A).unlinkGoogle()).status, 204);
});

test("changing the name requires a session and only changes the user's own account", async () => {
  assert.equal((await setup(null).patch({ name: "Ana" })).status, 401);
  assert.equal((await setup("cccccccc-0000-4000-8000-000000000000").patch({ name: "Ana" })).status, 401);
  const { names, patch } = setup(A);
  const res = await patch({ name: "  Ana   Souza  ", userId: B });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { name: "Ana Souza" });
  assert.deepEqual(names, { [A]: "Ana Souza" });
});

test("empty, blank, too long or invalid name: 400", async () => {
  const { names, patch } = setup(A);
  for (const body of [{}, { name: "" }, { name: "   " }, { name: 42 }, { name: "x".repeat(101) }, "x"]) {
    assert.equal((await patch(body)).status, 400, JSON.stringify(body));
  }
  assert.deepEqual(names, {});
});
