import { test } from "node:test";
import assert from "node:assert/strict";
import { httpsUrl } from "./site.ts";

test("httpsUrl accepts only valid https addresses", () => {
  assert.equal(httpsUrl(" https://ko-fi.com/alguem "), "https://ko-fi.com/alguem");
  for (const value of [undefined, "", "http://ko-fi.com/x", "javascript:alert(1)", "ko-fi.com/x", "https://"]) {
    assert.equal(httpsUrl(value), null, String(value));
  }
});
