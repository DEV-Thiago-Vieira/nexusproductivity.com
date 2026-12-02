import { test } from "node:test";
import assert from "node:assert/strict";
import { failureResult, vapidConfig } from "./sender.ts";

test("vapidConfig: exige as três variáveis preenchidas", () => {
  const env = { VAPID_PUBLIC_KEY: " pub ", VAPID_PRIVATE_KEY: "priv", VAPID_SUBJECT: "mailto:contato@example.com" };
  assert.deepEqual(vapidConfig(env), { publicKey: "pub", privateKey: "priv", subject: "mailto:contato@example.com" });
  for (const key of Object.keys(env)) {
    assert.equal(vapidConfig({ ...env, [key]: undefined }), null, key);
    assert.equal(vapidConfig({ ...env, [key]: "  " }), null, key);
  }
});

test("failureResult: 400, 401, 403, 404 e 410 são permanentes e apagam a assinatura", () => {
  for (const statusCode of [400, 401, 403, 404, 410]) assert.equal(failureResult({ statusCode }), "gone", String(statusCode));
});

test("failureResult: 429, 5xx e erros de rede tentam de novo", () => {
  for (const e of [{ statusCode: 429 }, { statusCode: 500 }, { statusCode: 502 }, { statusCode: 503 }, new Error("timeout"), null, "x"]) {
    assert.equal(failureResult(e), "failed", JSON.stringify(e));
  }
});
