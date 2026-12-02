import { test } from "node:test";
import assert from "node:assert/strict";
import { nextReturnRoute } from "./return-route.ts";

test("pages opened from settings return to settings", () => {
  for (const route of ["privacy", "terms", "status", "support", "changelog"] as const) {
    assert.equal(nextReturnRoute(null, "settings", route), "settings", route);
  }
});

test("moving between those pages keeps the way back to settings", () => {
  assert.equal(nextReturnRoute("settings", "terms", "privacy"), "settings");
  assert.equal(nextReturnRoute(null, "terms", "privacy"), null);
});

test("pages opened from anywhere else use their default back link", () => {
  assert.equal(nextReturnRoute(null, "home", "support"), null);
  assert.equal(nextReturnRoute(null, null, "terms"), null);
  assert.equal(nextReturnRoute(null, "login", "privacy"), null);
});

test("leaving to home, settings or login forgets the way back", () => {
  assert.equal(nextReturnRoute("settings", "terms", "home"), null);
  assert.equal(nextReturnRoute("settings", "terms", "settings"), null);
  assert.equal(nextReturnRoute("settings", "privacy", "login"), null);
  assert.equal(nextReturnRoute("settings", "terms", null), null);
});
