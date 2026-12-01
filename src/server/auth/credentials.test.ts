import { test } from "node:test";
import assert from "node:assert/strict";
import { createAuthorize, normalizeEmail } from "./credentials.ts";
import { hashPassword, verifyPassword } from "./password.ts";

test("e-mail normalizado: sem espaços e em minúsculas", () => {
  assert.equal(normalizeEmail("  Ana@Example.COM "), "ana@example.com");
});

test("senha guardada como hash, nunca em texto puro", async () => {
  const hash = await hashPassword("segredo123");
  assert.notEqual(hash, "segredo123");
  assert.match(hash, /^\$2[aby]\$/);
  assert.equal(await verifyPassword("segredo123", hash), true);
  assert.equal(await verifyPassword("outra-senha", hash), false);
});

const USER = { id: "aaaaaaaa-1111-4111-8111-111111111111", name: "Ana", email: "ana@example.com", image: null };

function setup(passwordHash: string | null) {
  const asked: string[] = [];
  const authorize = createAuthorize({
    findByEmail: async (email) => {
      asked.push(email);
      return email === USER.email ? { ...USER, passwordHash } : null;
    },
    verify: async (password, hash) => hash === `hash:${password}`,
  });
  return { authorize, asked };
}

test("login por e-mail e senha devolve o usuário sem o hash", async () => {
  const { authorize, asked } = setup("hash:segredo123");
  assert.deepEqual(await authorize({ email: " ANA@example.com", password: "segredo123" }), USER);
  assert.deepEqual(asked, ["ana@example.com"]);
});

test("login recusado: senha errada, usuário inexistente, conta só do Google ou dados inválidos", async () => {
  assert.equal(await setup("hash:segredo123").authorize({ email: USER.email, password: "errada" }), null);
  assert.equal(await setup("hash:segredo123").authorize({ email: "outro@example.com", password: "segredo123" }), null);
  assert.equal(await setup(null).authorize({ email: USER.email, password: "segredo123" }), null);
  assert.equal(await setup("hash:x").authorize({ email: 1, password: "x" }), null);
  assert.equal(await setup("hash:x").authorize(undefined), null);
});
