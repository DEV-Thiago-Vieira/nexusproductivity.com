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

test("sem sessão: 401 e ninguém é excluído", async () => {
  const { users, del } = setup(null);
  assert.equal((await del({ confirm: ACCOUNT_DELETE_CONFIRMATION })).status, 401);
  assert.equal(users.size, 2);
});

test("exige a palavra de confirmação exata", async () => {
  const { users, del } = setup(A);
  for (const body of [{}, { confirm: "excluir" }, { confirm: " EXCLUIR" }, "x"]) {
    assert.equal((await del(body)).status, 400);
  }
  assert.equal(users.size, 2);
});

test("exclui só a conta da sessão, ignorando ids no corpo", async () => {
  const { users, del } = setup(A);
  const res = await del({ confirm: ACCOUNT_DELETE_CONFIRMATION, userId: B });
  assert.equal(res.status, 204);
  assert.deepEqual([...users], [B]);
});

test("conta que já não existe recebe 401", async () => {
  const { del } = setup("cccccccc-0000-4000-8000-000000000000");
  assert.equal((await del({ confirm: ACCOUNT_DELETE_CONFIRMATION })).status, 401);
});

test("GET mostra como a própria conta entra, sem sessão 401", async () => {
  assert.equal((await setup(null).GET()).status, 401);
  const res = await setup(A).GET();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(await res.json(), { password: true, google: false });
  assert.deepEqual(await (await setup(B).GET()).json(), { password: false, google: true });
});

test("GET de conta que não existe mais recebe 401", async () => {
  assert.equal((await setup("cccccccc-0000-4000-8000-000000000000").GET()).status, 401);
});

test("desconectar o Google exige sessão", async () => {
  assert.equal((await setup(null).unlinkGoogle()).status, 401);
  assert.equal((await setup("cccccccc-0000-4000-8000-000000000000").unlinkGoogle()).status, 401);
});

test("conta sem senha não pode desconectar o Google, para não ficar sem acesso", async () => {
  const { methods, unlinkGoogle } = setup(B);
  const res = await unlinkGoogle();
  assert.equal(res.status, 409);
  assert.equal(methods[B].google, true);
});

test("conta com senha desconecta o próprio Google", async () => {
  const { methods, unlinkGoogle } = setup(A);
  methods[A] = { password: true, google: true };
  methods[B] = { password: true, google: true };
  assert.equal((await unlinkGoogle()).status, 204);
  assert.deepEqual(methods[A], { password: true, google: false });
  assert.equal(methods[B].google, true);
});

test("desconectar quando não há Google ligado não faz nada", async () => {
  assert.equal((await setup(A).unlinkGoogle()).status, 204);
});

test("alterar o nome exige sessão e só muda a própria conta", async () => {
  assert.equal((await setup(null).patch({ name: "Ana" })).status, 401);
  assert.equal((await setup("cccccccc-0000-4000-8000-000000000000").patch({ name: "Ana" })).status, 401);
  const { names, patch } = setup(A);
  const res = await patch({ name: "  Ana   Souza  ", userId: B });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { name: "Ana Souza" });
  assert.deepEqual(names, { [A]: "Ana Souza" });
});

test("nome vazio, só espaços, longo demais ou inválido: 400", async () => {
  const { names, patch } = setup(A);
  for (const body of [{}, { name: "" }, { name: "   " }, { name: 42 }, { name: "x".repeat(101) }, "x"]) {
    assert.equal((await patch(body)).status, 400, JSON.stringify(body));
  }
  assert.deepEqual(names, {});
});
