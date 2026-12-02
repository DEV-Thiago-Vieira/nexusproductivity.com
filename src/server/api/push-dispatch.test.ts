import { test } from "node:test";
import assert from "node:assert/strict";
import type { Task } from "../../shared/lib/types.ts";
import { CLAIM_TTL_MS, createDispatchHandler, DISPATCH_CONCURRENCY, isBearer, type DeliveryKey, type DispatchRepo, type PushPayload, type SendResult, type StoredSubscription } from "./push-dispatch.ts";

const SECRET = "cron-secret-for-tests";
const A = "aaaaaaaa-0000-4000-8000-000000000000";
const B = "bbbbbbbb-0000-4000-8000-000000000000";
const T1 = "11111111-1111-4111-8111-111111111111";
const T2 = "22222222-2222-4222-8222-222222222222";
const T3 = "33333333-3333-4333-8333-333333333333";
const MON = "2026-11-30";

const task = (id: string, text: string, time: string, over: Partial<Task> = {}): Task =>
  ({ id, text, priority: false, type: "periodic", weekdays: [1], time, doneOn: null, goalId: null, linkedOn: null, ...over }) as Task;

const sub = (id: string, userId: string, timeZone: string): StoredSubscription => ({
  id,
  userId,
  endpoint: `https://fcm.googleapis.com/fcm/send/${id}`,
  p256dh: "p",
  auth: "a",
  timeZone,
});

const keyOf = (k: DeliveryKey) => `${k.subscriptionId}|${k.taskId}|${k.day}|${k.time}`;

type Delivery = { claimedAt: Date; sentAt: Date | null };

function memoryRepo(subs: StoredSubscription[], tasks: Record<string, Task[]>) {
  const deliveries = new Map<string, Delivery>();
  const state = { subs: [...subs], deliveries, pruned: [] as Date[], asked: [] as { users: string[]; times: string[] }[] };
  const repo: DispatchRepo = {
    subscriptions: async () => state.subs.map((s) => ({ ...s })),
    tasksFor: async (userIds, times) => {
      state.asked.push({ users: [...userIds].sort(), times: [...times].sort() });
      return new Map(userIds.map((id) => [id, (tasks[id] ?? []).filter((t) => t.type !== "normal" && t.time && times.includes(t.time))]));
    },
    claim: async (key, at, staleBefore) => {
      const current = deliveries.get(keyOf(key));
      if (current && (current.sentAt !== null || current.claimedAt >= staleBefore)) return false;
      deliveries.set(keyOf(key), { claimedAt: at, sentAt: null });
      return true;
    },
    confirm: async (key, at) => {
      const current = deliveries.get(keyOf(key));
      if (current) current.sentAt = at;
    },
    release: async (key) => {
      deliveries.delete(keyOf(key));
    },
    remove: async (id) => {
      state.subs = state.subs.filter((s) => s.id !== id);
      for (const k of [...deliveries.keys()]) if (k.startsWith(`${id}|`)) deliveries.delete(k);
    },
    prune: async (before) => {
      state.pruned.push(before);
    },
  };
  return { repo, state };
}

const confirmed = (state: { deliveries: Map<string, Delivery> }) =>
  [...state.deliveries].filter(([, d]) => d.sentAt !== null).map(([k]) => k).sort();

type Sent = { subscription: string; payload: PushPayload };

function setup({
  subs = [sub("s-a", A, "America/Sao_Paulo"), sub("s-b", B, "Asia/Tokyo")],
  tasks = {
    [A]: [task(T1, "Remédio", "08:00"), task(T2, "Feita", "08:00", { doneOn: MON })],
    [B]: [task(T3, "Treino", "20:00")],
  } as Record<string, Task[]>,
  secret = SECRET as string | null,
  configured = true,
  result = ((): SendResult => "sent") as (id: string) => SendResult | Promise<SendResult>,
  now = new Date("2026-11-30T11:02:00Z"),
} = {}) {
  const { repo, state } = memoryRepo(subs, tasks);
  const sent: Sent[] = [];
  let clock = now;
  const handler = createDispatchHandler({
    secret: secret ?? undefined,
    send: configured
      ? async (s, payload) => {
          sent.push({ subscription: s.id, payload });
          return result(s.id);
        }
      : null,
    repo,
    now: () => clock,
  });
  const call = (auth: string | null = `Bearer ${SECRET}`, method = "GET") =>
    handler(new Request("http://localhost/api/push/dispatch", { method, headers: auth === null ? {} : { authorization: auth } }));
  return { call, sent, state, setNow: (d: Date) => (clock = d) };
}

test("isBearer compara o segredo inteiro", () => {
  assert.equal(isBearer(`Bearer ${SECRET}`, SECRET), true);
  for (const bad of [null, "", SECRET, `Bearer ${SECRET}x`, `Bearer ${SECRET.slice(0, -1)}`, `bearer ${SECRET}`, `Bearer  ${SECRET}`]) {
    assert.equal(isBearer(bad, SECRET), false, String(bad));
  }
});

test("sem CRON_SECRET configurado: 503 e nada é enviado", async () => {
  for (const secret of [null, "", "   "]) {
    const { call, sent } = setup({ secret });
    assert.equal((await call(`Bearer ${secret}`)).status, 503);
    assert.equal(sent.length, 0);
  }
});

test("segredo ausente ou errado: 401 e nada é enviado", async () => {
  const { call, sent, state } = setup();
  for (const auth of [null, "Bearer errado", SECRET, `Basic ${SECRET}`]) assert.equal((await call(auth)).status, 401);
  assert.equal(sent.length, 0);
  assert.equal(state.deliveries.size, 0);
});

test("sem chaves VAPID: 503 mesmo com o segredo certo", async () => {
  const { call, sent } = setup({ configured: false });
  assert.equal((await call()).status, 503);
  assert.equal(sent.length, 0);
});

test("envia a cada assinatura só as tarefas do próprio usuário, no fuso dele", async () => {
  const { call, sent, state } = setup();
  const res = await call();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(await res.json(), { sent: 2, failed: 0, removed: 0 });
  assert.deepEqual(
    [...sent].sort((x, y) => x.subscription.localeCompare(y.subscription)),
    [
      { subscription: "s-a", payload: { title: "Remédio", body: "Nexus · 08:00", tag: `${T1}:08:00`, url: "/" } },
      { subscription: "s-b", payload: { title: "Treino", body: "Nexus · 20:00", tag: `${T3}:20:00`, url: "/" } },
    ],
  );
  assert.deepEqual(confirmed(state), [`s-a|${T1}|${MON}|08:00`, `s-b|${T3}|${MON}|20:00`]);
});

test("aceita POST além de GET", async () => {
  const { call, sent } = setup();
  assert.equal((await call(`Bearer ${SECRET}`, "POST")).status, 200);
  assert.equal(sent.length, 2);
});

test("cron atrasado ainda entrega dentro da janela de tolerância, e não fora dela", async () => {
  const late = setup({ now: new Date("2026-11-30T11:04:59Z") });
  await late.call();
  assert.equal(late.sent.length, 2);
  const tooLate = setup({ now: new Date("2026-11-30T11:05:00Z") });
  await tooLate.call();
  assert.equal(tooLate.sent.length, 0);
});

test("o mesmo lembrete não é entregue duas vezes à mesma assinatura", async () => {
  const { call, sent, setNow } = setup();
  await call();
  setNow(new Date("2026-11-30T11:03:00Z"));
  const res = await call();
  assert.deepEqual(await res.json(), { sent: 0, failed: 0, removed: 0 });
  assert.equal(sent.length, 2);
});

test("cada aparelho do usuário recebe o seu", async () => {
  const { call, sent } = setup({ subs: [sub("s-a", A, "America/Sao_Paulo"), sub("s-a2", A, "America/Sao_Paulo")] });
  await call();
  assert.deepEqual(sent.map((s) => s.subscription).sort(), ["s-a", "s-a2"]);
});

test("assinatura recusada de vez pelo serviço é apagada", async () => {
  const { call, state } = setup({ result: (id) => (id === "s-a" ? "gone" : "sent") });
  const res = await call();
  assert.deepEqual(await res.json(), { sent: 1, failed: 0, removed: 1 });
  assert.deepEqual(
    state.subs.map((s) => s.id),
    ["s-b"],
  );
  assert.deepEqual(confirmed(state), [`s-b|${T3}|${MON}|20:00`]);
});

test("falha temporária libera o lembrete para a próxima rodada", async () => {
  let fail = true;
  const { call, sent, state, setNow } = setup({ result: (id) => (fail && id === "s-a" ? "failed" : "sent") });
  assert.deepEqual(await (await call()).json(), { sent: 1, failed: 1, removed: 0 });
  assert.ok(![...state.deliveries.keys()].some((k) => k.startsWith("s-a|")));
  fail = false;
  setNow(new Date("2026-11-30T11:03:00Z"));
  assert.deepEqual(await (await call()).json(), { sent: 1, failed: 0, removed: 0 });
  assert.equal(sent.length, 3);
});

test("fuso inválido guardado não derruba as outras assinaturas", async () => {
  const { call, sent } = setup({ subs: [sub("s-x", A, "Marte/Base"), sub("s-a", A, "America/Sao_Paulo")] });
  assert.equal((await call()).status, 200);
  assert.deepEqual(
    sent.map((s) => s.subscription),
    ["s-a"],
  );
});

test("limpa o registro de entregas antigas", async () => {
  const { call, state } = setup();
  await call();
  assert.equal(state.pruned.length, 1);
  assert.ok(state.pruned[0] < new Date("2026-11-29T11:02:00Z"));
});

test("sem assinaturas não consulta tarefas", async () => {
  const { call, state } = setup({ subs: [] });
  assert.deepEqual(await (await call()).json(), { sent: 0, failed: 0, removed: 0 });
  assert.deepEqual(state.asked, []);
});

test("busca só as tarefas dos donos das assinaturas, nos horários da janela de cada fuso", async () => {
  const { call, state } = setup();
  await call();
  assert.deepEqual(state.asked, [
    { users: [A, B], times: ["07:58", "07:59", "08:00", "08:01", "08:02", "19:58", "19:59", "20:00", "20:01", "20:02"] },
  ]);
});

test("reserva interrompida antes do envio é retomada depois da margem de expiração", async () => {
  const { call, sent, state } = setup({ subs: [sub("s-a", A, "America/Sao_Paulo")] });
  state.deliveries.set(`s-a|${T1}|${MON}|08:00`, { claimedAt: new Date(Date.parse("2026-11-30T11:02:00Z") - CLAIM_TTL_MS - 1), sentAt: null });
  assert.deepEqual(await (await call()).json(), { sent: 1, failed: 0, removed: 0 });
  assert.equal(sent.length, 1);
  assert.deepEqual(confirmed(state), [`s-a|${T1}|${MON}|08:00`]);
});

test("reserva recente de outra rodada não é enviada de novo", async () => {
  const { call, sent, state } = setup({ subs: [sub("s-a", A, "America/Sao_Paulo")] });
  state.deliveries.set(`s-a|${T1}|${MON}|08:00`, { claimedAt: new Date(Date.parse("2026-11-30T11:02:00Z") - CLAIM_TTL_MS + 1000), sentAt: null });
  assert.deepEqual(await (await call()).json(), { sent: 0, failed: 0, removed: 0 });
  assert.equal(sent.length, 0);
});

test("envia com concorrência limitada", async () => {
  const subs = Array.from({ length: 25 }, (_, i) => sub(`s-${i}`, A, "America/Sao_Paulo"));
  let active = 0;
  let peak = 0;
  const { call, sent } = setup({
    subs,
    result: async (): Promise<SendResult> => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 2));
      active--;
      return "sent";
    },
  });
  assert.deepEqual(await (await call()).json(), { sent: 25, failed: 0, removed: 0 });
  assert.equal(sent.length, 25);
  assert.ok(peak > 1 && peak <= DISPATCH_CONCURRENCY, String(peak));
});
