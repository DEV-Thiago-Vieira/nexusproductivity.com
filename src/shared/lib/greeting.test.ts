import { test } from "node:test";
import assert from "node:assert/strict";
import { firstName } from "./greeting.ts";

test("firstName takes the first word of the name", () => {
  assert.equal(firstName("Ana Maria Souza"), "Ana");
  assert.equal(firstName("  joão  "), "joão");
  assert.equal(firstName(""), null);
  assert.equal(firstName("   "), null);
  assert.equal(firstName(null), null);
  assert.equal(firstName(undefined), null);
});
