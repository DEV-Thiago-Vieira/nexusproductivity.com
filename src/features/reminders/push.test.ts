import { test } from "node:test";
import assert from "node:assert/strict";
import {
  decodeKey,
  disablePush,
  enablePush,
  fetchPublicKey,
  pushSupport,
  refreshPush,
  reminderPrompt,
  settleWithin,
  signOutAfter,
  subscriptionBody,
  type PushManagerLike,
  type PushSubscriptionLike,
} from "./push.ts";

const KEY = "BAEC";
const OTHER_KEY = "BAED";
const TZ = "America/Sao_Paulo";

type Sent = { url: string; method: string; body: unknown };

function fakeFetch(status: Record<string, number> = {}) {
  const sent: Sent[] = [];
  const fetch = async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    sent.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const code = status[`${method} ${url}`] ?? 204;
    if (method === "GET" && url === "/api/push/key" && code === 200) return Response.json({ publicKey: KEY });
    return new Response(null, { status: code });
  };
  return { fetch, sent };
}

function fakeManager(existing: { endpoint: string; key: string } | null = null) {
  const log: string[] = [];
  let current: PushSubscriptionLike | null = null;
  const make = (endpoint: string, key: Uint8Array): PushSubscriptionLike => {
    const sub: PushSubscriptionLike = {
      endpoint,
      options: { applicationServerKey: key.buffer as ArrayBuffer },
      toJSON: () => ({ endpoint, expirationTime: null, keys: { p256dh: "p", auth: "a" } }),
      unsubscribe: async () => {
        log.push(`unsubscribe ${endpoint}`);
        if (current === sub) current = null;
        return true;
      },
    };
    return sub;
  };
  if (existing) current = make(existing.endpoint, decodeKey(existing.key));
  let counter = 0;
  const manager: PushManagerLike = {
    getSubscription: async () => current,
    subscribe: async (options) => {
      const key = options.applicationServerKey;
      log.push(`subscribe ${Array.from(key).join(",")}`);
      current = make(`https://push.test/${++counter}`, key);
      return current;
    },
  };
  return { manager, log, current: () => current };
}

test("pushSupport distingue suporte, iOS sem o app instalado e navegador sem suporte", () => {
  const full = { serviceWorker: true, pushManager: true, notification: true, ios: false, standalone: false };
  assert.equal(pushSupport(full), "supported");
  assert.equal(pushSupport({ ...full, ios: true, standalone: true }), "supported");
  assert.equal(pushSupport({ ...full, ios: true, pushManager: false, notification: false }), "ios-install");
  assert.equal(pushSupport({ ...full, pushManager: false }), "unsupported");
  assert.equal(pushSupport({ ...full, serviceWorker: false }), "unsupported");
  assert.equal(pushSupport({ ...full, notification: false }), "unsupported");
});

test("decodeKey converte a chave pública base64url em bytes", () => {
  assert.deepEqual(Array.from(decodeKey("BAEC")), [4, 1, 2]);
  assert.deepEqual(Array.from(decodeKey("-_8")), [251, 255]);
});

test("subscriptionBody envia só endpoint, chaves e fuso", () => {
  const keys = { p256dh: "p", auth: "a" };
  assert.deepEqual(subscriptionBody({ endpoint: "https://push.test/1", expirationTime: 9, keys }, TZ), { endpoint: "https://push.test/1", keys, timeZone: TZ });
  assert.equal(subscriptionBody({ endpoint: "e", keys: { auth: "a" } }, TZ), null);
  assert.equal(subscriptionBody({ keys }, TZ), null);
});

test("fetchPublicKey devolve a chave só quando o servidor tem push configurado", async () => {
  assert.equal(await fetchPublicKey(fakeFetch({ "GET /api/push/key": 200 }).fetch), KEY);
  assert.equal(await fetchPublicKey(fakeFetch({ "GET /api/push/key": 503 }).fetch), null);
  assert.equal(await fetchPublicKey(async () => Response.json({ publicKey: 1 })), null);
  assert.equal(await fetchPublicKey(async () => Promise.reject(new TypeError("offline"))), null);
});

test("enablePush pede permissão, assina com a chave do servidor e envia a assinatura", async () => {
  const { fetch, sent } = fakeFetch();
  const { manager, log } = fakeManager();
  const result = await enablePush({ manager, fetch, publicKey: KEY, timeZone: TZ, permission: Promise.resolve("granted") });
  assert.equal(result, "enabled");
  assert.deepEqual(log, ["subscribe 4,1,2"]);
  assert.deepEqual(sent, [{ url: "/api/push/subscribe", method: "POST", body: { endpoint: "https://push.test/1", keys: { p256dh: "p", auth: "a" }, timeZone: TZ } }]);
});

test("enablePush para quando a permissão é negada", async () => {
  const { fetch, sent } = fakeFetch();
  const { manager, log } = fakeManager();
  for (const permission of ["denied", "default"] as const) {
    assert.equal(await enablePush({ manager, fetch, publicKey: KEY, timeZone: TZ, permission: Promise.resolve(permission) }), "denied");
  }
  assert.deepEqual(log, []);
  assert.deepEqual(sent, []);
});

test("enablePush desfaz a assinatura local quando o servidor recusa", async () => {
  for (const [status, expected] of [[503, "unconfigured"], [401, "failed"], [413, "failed"], [400, "failed"]] as const) {
    const { fetch } = fakeFetch({ "POST /api/push/subscribe": status });
    const fake = fakeManager();
    const result = await enablePush({ manager: fake.manager, fetch, publicKey: KEY, timeZone: TZ, permission: Promise.resolve("granted") });
    assert.equal(result, expected, String(status));
    assert.equal(fake.current(), null);
  }
});

test("enablePush trata falha de rede e de assinatura como erro", async () => {
  const { manager } = fakeManager();
  const offline = async () => Promise.reject(new TypeError("offline"));
  assert.equal(await enablePush({ manager, fetch: offline, publicKey: KEY, timeZone: TZ, permission: Promise.resolve("granted") }), "failed");
  const broken: PushManagerLike = { getSubscription: async () => null, subscribe: async () => Promise.reject(new Error("x")) };
  assert.equal(await enablePush({ manager: broken, fetch: fakeFetch().fetch, publicKey: KEY, timeZone: TZ, permission: Promise.resolve("granted") }), "failed");
});

test("enablePush troca uma assinatura feita com outra chave", async () => {
  const { fetch } = fakeFetch();
  const { manager, log } = fakeManager({ endpoint: "https://push.test/old", key: OTHER_KEY });
  assert.equal(await enablePush({ manager, fetch, publicKey: KEY, timeZone: TZ, permission: Promise.resolve("granted") }), "enabled");
  assert.deepEqual(log, ["unsubscribe https://push.test/old", "subscribe 4,1,2"]);
});

test("refreshPush reenvia a assinatura existente com o fuso atual", async () => {
  const { fetch, sent } = fakeFetch();
  const { manager, log } = fakeManager({ endpoint: "https://push.test/a", key: KEY });
  assert.equal(await refreshPush({ manager, fetch, publicKey: KEY, timeZone: "Europe/Lisbon" }), "enabled");
  assert.deepEqual(log, []);
  assert.deepEqual(sent, [{ url: "/api/push/subscribe", method: "POST", body: { endpoint: "https://push.test/a", keys: { p256dh: "p", auth: "a" }, timeZone: "Europe/Lisbon" } }]);
});

test("refreshPush assina de novo quando a chave do servidor mudou", async () => {
  const { fetch, sent } = fakeFetch();
  const { manager, log } = fakeManager({ endpoint: "https://push.test/a", key: OTHER_KEY });
  assert.equal(await refreshPush({ manager, fetch, publicKey: KEY, timeZone: TZ }), "enabled");
  assert.deepEqual(log, ["unsubscribe https://push.test/a", "subscribe 4,1,2"]);
  assert.equal((sent[0].body as { endpoint: string }).endpoint, "https://push.test/1");
});

test("refreshPush não faz nada sem assinatura neste aparelho", async () => {
  const { fetch, sent } = fakeFetch();
  assert.equal(await refreshPush({ manager: fakeManager().manager, fetch, publicKey: KEY, timeZone: TZ }), "skipped");
  assert.deepEqual(sent, []);
});

test("refreshPush mantém a assinatura local quando o envio falha", async () => {
  const { fetch } = fakeFetch({ "POST /api/push/subscribe": 503 });
  const fake = fakeManager({ endpoint: "https://push.test/a", key: KEY });
  assert.equal(await refreshPush({ manager: fake.manager, fetch, publicKey: KEY, timeZone: TZ }), "unconfigured");
  assert.ok(fake.current());
});

test("disablePush apaga a assinatura no servidor antes de cancelar no navegador", async () => {
  const order: string[] = [];
  const { manager, log, current } = fakeManager({ endpoint: "https://push.test/a", key: KEY });
  const fetch = async (url: string, init?: RequestInit) => {
    order.push(`${init?.method} ${url} ${init?.body}`);
    order.push(...log.splice(0));
    return new Response(null, { status: 204 });
  };
  await disablePush({ manager, fetch });
  order.push(...log);
  assert.deepEqual(order, [`DELETE /api/push/subscribe {"endpoint":"https://push.test/a"}`, "unsubscribe https://push.test/a"]);
  assert.equal(current(), null);
});

test("disablePush cancela no navegador mesmo sem rede", async () => {
  const { manager, current } = fakeManager({ endpoint: "https://push.test/a", key: KEY });
  await disablePush({ manager, fetch: async () => Promise.reject(new TypeError("offline")) });
  assert.equal(current(), null);
});

test("disablePush sem assinatura não chama o servidor", async () => {
  const { fetch, sent } = fakeFetch();
  await disablePush({ manager: fakeManager().manager, fetch });
  assert.deepEqual(sent, []);
});

test("disablePush desiste do DELETE que não responde e cancela no navegador", async () => {
  const { manager, current } = fakeManager({ endpoint: "https://push.test/a", key: KEY });
  let signal: AbortSignal | undefined;
  const hang = (_url: string, init?: RequestInit) =>
    new Promise<Response>((_, reject) => {
      signal = init?.signal ?? undefined;
      signal?.addEventListener("abort", () => reject(signal?.reason));
    });
  await disablePush({ manager, fetch: hang, timeoutMs: 10 });
  assert.ok(signal instanceof AbortSignal);
  assert.equal(current(), null);
});

test("disablePush usa 5 s de limite por padrão", async () => {
  const { manager } = fakeManager({ endpoint: "https://push.test/a", key: KEY });
  let signal: AbortSignal | null | undefined;
  await disablePush({ manager, fetch: async (_url, init) => ((signal = init?.signal), new Response(null, { status: 204 })) });
  assert.ok(signal instanceof AbortSignal);
});

test("signOutAfter sempre encerra a sessão, mesmo quando a limpeza falha", async () => {
  const order: string[] = [];
  await signOutAfter(async () => void order.push("release"), async () => void order.push("signOut"));
  await signOutAfter(async () => Promise.reject(new Error("x")), async () => void order.push("signOut"));
  assert.deepEqual(order, ["release", "signOut", "signOut"]);
});

test("settleWithin devolve o valor a tempo ou o padrão quando o prazo vence", async () => {
  assert.equal(await settleWithin(Promise.resolve("pronto"), 1000, null), "pronto");
  assert.equal(await settleWithin(new Promise(() => {}), 5, null), null);
  assert.equal(await settleWithin(Promise.reject(new Error("x")), 1000, null), null);
});

test("reminderPrompt não pede nada quando as notificações estão bloqueadas", () => {
  for (const signedIn of [true, false]) {
    assert.equal(reminderPrompt({ permission: "denied", signedIn, support: "supported", optedOut: false }), "skip");
  }
});

test("reminderPrompt ativa o push para quem está logado em navegador com suporte", () => {
  assert.equal(reminderPrompt({ permission: "default", signedIn: true, support: "supported", optedOut: false }), "push");
  assert.equal(reminderPrompt({ permission: "granted", signedIn: true, support: "supported", optedOut: false }), "push");
});

test("reminderPrompt respeita quem desativou os lembretes neste aparelho", () => {
  assert.equal(reminderPrompt({ permission: "granted", signedIn: true, support: "supported", optedOut: true }), "skip");
  assert.equal(reminderPrompt({ permission: "default", signedIn: true, support: "supported", optedOut: true }), "permission");
});

test("reminderPrompt só pede a permissão para os avisos com o app aberto quando não há push", () => {
  assert.equal(reminderPrompt({ permission: "default", signedIn: false, support: "supported", optedOut: false }), "permission");
  assert.equal(reminderPrompt({ permission: "default", signedIn: true, support: "ios-install", optedOut: false }), "permission");
  assert.equal(reminderPrompt({ permission: "default", signedIn: true, support: "unsupported", optedOut: false }), "permission");
  assert.equal(reminderPrompt({ permission: "granted", signedIn: false, support: "supported", optedOut: false }), "skip");
});
