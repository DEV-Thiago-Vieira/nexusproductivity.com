import { test } from "node:test";
import assert from "node:assert/strict";
import { passwordStrength } from "./password-strength.ts";

test("vazia não tem força", () => {
  assert.equal(passwordStrength(""), null);
});

test("curtas, comuns ou repetitivas são fracas", () => {
  for (const pw of ["abc", "Ab1!", "12345678", "password", "senha123", "qwerty123", "aaaaaaaaaaaa", "abcdefgh", "11111111a"]) {
    assert.equal(passwordStrength(pw), "weak", pw);
  }
});

test("8 ou mais caracteres com alguma variedade são médias", () => {
  for (const pw of ["gatoazul7", "Bicicleta", "verde-mar"]) {
    assert.equal(passwordStrength(pw), "medium", pw);
  }
});

test("longas e variadas são fortes", () => {
  for (const pw of ["Gato-Azul-2026", "minha casa tem 3 portas", "T!g3r_Lua#9x"]) {
    assert.equal(passwordStrength(pw), "strong", pw);
  }
});
