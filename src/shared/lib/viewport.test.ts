import { test } from "node:test";
import assert from "node:assert/strict";
import { isKeyboardOpen, trackViewport } from "./viewport.ts";

test("trackViewport: keeps the largest height seen at the same width", () => {
  let v = trackViewport(null, 400, 800);
  assert.deepEqual(v, { width: 400, height: 800, fullHeight: 800 });
  v = trackViewport(v, 400, 450);
  assert.deepEqual(v, { width: 400, height: 450, fullHeight: 800 });
  v = trackViewport(v, 400, 800);
  assert.deepEqual(v, { width: 400, height: 800, fullHeight: 800 });
});

test("trackViewport: rotating the screen restarts the measurement", () => {
  const v = trackViewport(trackViewport(null, 400, 800), 800, 380);
  assert.deepEqual(v, { width: 800, height: 380, fullHeight: 380 });
});

test("isKeyboardOpen: the keyboard is open when the visible area shrinks a lot", () => {
  assert.equal(isKeyboardOpen(null), false);
  assert.equal(isKeyboardOpen({ width: 400, height: 800, fullHeight: 800 }), false);
  assert.equal(isKeyboardOpen({ width: 400, height: 700, fullHeight: 800 }), false);
  assert.equal(isKeyboardOpen({ width: 400, height: 450, fullHeight: 800 }), true);
});
