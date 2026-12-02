import { test } from "node:test";
import assert from "node:assert/strict";
import { createRegisterHandler, type NewUser } from "./register.ts";

function setup() {
  const users: (NewUser & { id: string })[] = [];
  const POST = createRegisterHandler({
    users: {
      create: async (user) => {
        if (users.some((u) => u.email === user.email)) return null;
        const created = { ...user, id: crypto.randomUUID() };
        users.push(created);
        return { id: created.id };
      },
    },
    hash: async (password) => `hash:${password}`,
  });
  const post = (body: unknown) =>
    POST(new Request("http://localhost/api/register", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));
  return { users, post };
}

test("sign-up creates the user with a normalized email and a hashed password", async () => {
  const { users, post } = setup();
  const res = await post({ name: " Ana ", email: " Ana@Example.com ", password: "segredo123" });
  assert.equal(res.status, 201);
  const { id } = await res.json();
  assert.deepEqual(users, [{ id, name: "Ana", email: "ana@example.com", passwordHash: "hash:segredo123" }]);
});

test("the name is optional", async () => {
  const { users, post } = setup();
  assert.equal((await post({ email: "a@b.co", password: "segredo123" })).status, 201);
  assert.equal((await post({ name: "  ", email: "c@d.co", password: "segredo123" })).status, 201);
  assert.deepEqual(
    users.map((u) => u.name),
    [null, null],
  );
});

test("an invalid sign-up returns 400 with a message", async () => {
  const { users, post } = setup();
  for (const body of [
    "{",
    null,
    [],
    { email: "a@b.co" },
    { email: "a@b.co", password: "curta" },
    { email: "a@b.co", password: "x".repeat(73) },
    { email: "sem-arroba", password: "segredo123" },
    { email: 3, password: "segredo123" },
    { name: 3, email: "a@b.co", password: "segredo123" },
    { name: "x".repeat(101), email: "a@b.co", password: "segredo123" },
  ]) {
    const res = await post(body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(typeof (await res.json()).error, "string");
  }
  assert.equal(users.length, 0);
});

test("an email already registered returns 409, even with uppercase letters", async () => {
  const { users, post } = setup();
  await post({ email: "ana@example.com", password: "segredo123" });
  const res = await post({ email: "ANA@example.com", password: "outra-senha" });
  assert.equal(res.status, 409);
  assert.equal(users.length, 1);
});
