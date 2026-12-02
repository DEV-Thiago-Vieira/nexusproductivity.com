import { test } from "node:test";
import assert from "node:assert/strict";
import { passwordStrength } from "./password-strength.ts";

test("an empty password has no strength", () => {
  assert.equal(passwordStrength(""), null);
});

test("short, common or repetitive passwords are weak", () => {
  for (const pw of ["abc", "Ab1!", "12345678", "password", "senha123", "qwerty123", "aaaaaaaaaaaa", "abcdefgh", "11111111a"]) {
    assert.equal(passwordStrength(pw), "weak", pw);
  }
});

test("8 or more characters with some variety are medium", () => {
  for (const pw of ["gatoazul7", "Bicicleta", "verde-mar"]) {
    assert.equal(passwordStrength(pw), "medium", pw);
  }
});

test("long and varied passwords are strong", () => {
  for (const pw of ["Gato-Azul-2026", "minha casa tem 3 portas", "T!g3r_Lua#9x"]) {
    assert.equal(passwordStrength(pw), "strong", pw);
  }
});
