import { test } from "node:test";
import assert from "node:assert/strict";
import { historyHidden, setHistoryHidden } from "./history-visibility.ts";

const memory = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    data,
  };
};

test("the goal history is shown until it is hidden on this device", () => {
  const storage = memory();
  assert.equal(historyHidden(storage), false);
  setHistoryHidden(storage, true);
  assert.equal(historyHidden(storage), true);
  setHistoryHidden(storage, false);
  assert.equal(historyHidden(storage), false);
  assert.equal(storage.data.size, 0);
});

test("unknown values and a blocked storage fall back to showing the history", () => {
  const storage = memory();
  storage.setItem("nexus:goal-history-hidden", "maybe");
  assert.equal(historyHidden(storage), false);
  const blocked = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
    removeItem: () => {
      throw new Error("blocked");
    },
  };
  assert.equal(historyHidden(blocked), false);
  assert.doesNotThrow(() => setHistoryHidden(blocked, true));
});
