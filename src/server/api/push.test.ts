import { test } from "node:test";
import assert from "node:assert/strict";
import { createPushHandlers, type NewSubscription } from "./push.ts";

const A = "aaaaaaaa-0000-4000-8000-000000000000";
const B = "bbbbbbbb-0000-4000-8000-000000000000";
const PUBLIC_KEY = "BPublicKeyForTests";

const P256DH = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 7)]).toString("base64url");
const AUTH = Buffer.alloc(16, 9).toString("base64url");
const ENDPOINT = "https://fcm.googleapis.com/fcm/send/abc123";

const valid = (over: Record<string, unknown> = {}) => ({
  endpoint: ENDPOINT,
  expirationTime: null,
  keys: { p256dh: P256DH, auth: AUTH },
  timeZone: "America/Sao_Paulo",
  ...over,
});

type Stored = NewSubscription & { userId: string };

function setup(userId: string | null, publicKey: string | null = PUBLIC_KEY) {
  const users = new Set([A, B]);
  const stored = new Map<string, Stored>();
  const handlers = createPushHandlers({
    getUserId: async () => userId,
    publicKey,
    repo: {
      save: async (owner, sub) => {
        if (!users.has(owner)) return false;
        stored.set(sub.endpoint, { ...sub, userId: owner });
        return true;
      },
      remove: async (owner, endpoint) => {
        if (stored.get(endpoint)?.userId === owner) stored.delete(endpoint);
      },
    },
  });
  const send = (method: "POST" | "DELETE", body: unknown) =>
    (method === "POST" ? handlers.subscribe : handlers.unsubscribe)(
      new Request("http://localhost/api/push/subscribe", { method, body: typeof body === "string" ? body : JSON.stringify(body) }),
    );
  return { stored, users, key: handlers.key, post: (body: unknown) => send("POST", body), del: (body: unknown) => send("DELETE", body) };
}

test("public key: 200 with the key, 503 when push is not configured", async () => {
  const res = setup(null).key();
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { publicKey: PUBLIC_KEY });
  assert.equal(setup(null, null).key().status, 503);
});

test("without push configured: subscribe and unsubscribe answer 503 without saving", async () => {
  const { stored, post, del } = setup(A, null);
  assert.equal((await post(valid())).status, 503);
  assert.equal((await del({ endpoint: ENDPOINT })).status, 503);
  assert.equal(stored.size, 0);
});

test("no session: 401 and nothing is saved", async () => {
  const { stored, post, del } = setup(null);
  assert.equal((await post(valid())).status, 401);
  assert.equal((await del({ endpoint: ENDPOINT })).status, 401);
  assert.equal(stored.size, 0);
});

test("an account that no longer exists gets 401", async () => {
  const { stored, post } = setup("cccccccc-0000-4000-8000-000000000000");
  assert.equal((await post(valid())).status, 401);
  assert.equal(stored.size, 0);
});

test("a valid subscription is saved for the session user, with a canonical time zone, its language and no extra fields", async () => {
  const { stored, post } = setup(A);
  const res = await post(valid({ userId: B, timeZone: "utc", locale: "pt", extra: "x" }));
  assert.equal(res.status, 204);
  assert.deepEqual(stored.get(ENDPOINT), { userId: A, endpoint: ENDPOINT, p256dh: P256DH, auth: AUTH, timeZone: "UTC", locale: "pt" });
});

test("a subscription without a language is saved without changing the stored one", async () => {
  const { stored, post } = setup(A);
  assert.equal((await post(valid())).status, 204);
  assert.equal("locale" in (stored.get(ENDPOINT) ?? {}), false);
});

test("keys with base64 padding are normalized", async () => {
  const { stored, post } = setup(A);
  assert.equal((await post(valid({ keys: { p256dh: `${P256DH}=`, auth: `${AUTH}==` } }))).status, 204);
  assert.equal(stored.get(ENDPOINT)?.p256dh, P256DH);
  assert.equal(stored.get(ENDPOINT)?.auth, AUTH);
});

test("known push services are accepted", async () => {
  const { stored, post } = setup(A);
  for (const endpoint of [
    "https://fcm.googleapis.com/fcm/send/x",
    "https://updates.push.services.mozilla.com/wpush/v2/x",
    "https://web.push.apple.com/x",
    "https://wns2-par02p.notify.windows.com/w/?token=x",
  ]) {
    assert.equal((await post(valid({ endpoint }))).status, 204, endpoint);
  }
  assert.equal(stored.size, 4);
});

test("an invalid subscription returns 400 without saving", async () => {
  const { stored, post } = setup(A);
  const shortKey = Buffer.concat([Buffer.from([4]), Buffer.alloc(10)]).toString("base64url");
  const notUncompressed = Buffer.concat([Buffer.from([2]), Buffer.alloc(64)]).toString("base64url");
  for (const body of [
    "{",
    null,
    {},
    valid({ endpoint: "http://fcm.googleapis.com/fcm/send/x" }),
    valid({ endpoint: "https://evil.example.com/push" }),
    valid({ endpoint: "https://fcm.googleapis.com.evil.com/x" }),
    valid({ endpoint: "https://localhost/x" }),
    valid({ endpoint: "https://fcm.googleapis.com:8443/x" }),
    valid({ endpoint: "https://user:pw@fcm.googleapis.com/x" }),
    valid({ endpoint: `https://fcm.googleapis.com/${"x".repeat(2048)}` }),
    valid({ endpoint: "not a url" }),
    valid({ keys: { p256dh: shortKey, auth: AUTH } }),
    valid({ keys: { p256dh: notUncompressed, auth: AUTH } }),
    valid({ keys: { p256dh: P256DH, auth: "a+b/c" } }),
    valid({ keys: { p256dh: P256DH, auth: Buffer.alloc(8).toString("base64url") } }),
    valid({ keys: { p256dh: P256DH } }),
    valid({ timeZone: "Marte/Base" }),
    valid({ timeZone: undefined }),
    valid({ locale: "fr" }),
    valid({ locale: 1 }),
  ]) {
    const res = await post(body);
    assert.equal(res.status, 400, JSON.stringify(body)?.slice(0, 120));
    assert.equal(typeof (await res.json()).error, "string");
  }
  assert.equal(stored.size, 0);
});

test("a body that is too large returns 413", async () => {
  assert.equal((await setup(A).post(valid({ padding: "x".repeat(10_000) }))).status, 413);
});

test("unsubscribing removes only the user's own subscription", async () => {
  const a = setup(A);
  await a.post(valid());
  const other = "https://fcm.googleapis.com/fcm/send/de-b";
  a.stored.set(other, { userId: B, endpoint: other, p256dh: P256DH, auth: AUTH, timeZone: "UTC" });
  assert.equal((await a.del({ endpoint: other })).status, 204);
  assert.ok(a.stored.has(other));
  assert.equal((await a.del({ endpoint: ENDPOINT })).status, 204);
  assert.ok(!a.stored.has(ENDPOINT));
  assert.equal((await a.del({ endpoint: ENDPOINT })).status, 204);
});

test("unsubscribing with an invalid body returns 400", async () => {
  const { del } = setup(A);
  for (const body of ["{", {}, { endpoint: 3 }, { endpoint: "x" }, { endpoint: `https://a.co/${"x".repeat(2048)}` }]) {
    assert.equal((await del(body)).status, 400, JSON.stringify(body)?.slice(0, 80));
  }
});
