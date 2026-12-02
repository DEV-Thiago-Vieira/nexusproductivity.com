import type { Locale } from "../../i18n/locales.ts";

export type PushSupport = "supported" | "ios-install" | "unsupported";

export type PushResult = "enabled" | "denied" | "unconfigured" | "failed";

type PushJson = { endpoint?: string; expirationTime?: number | null; keys?: Record<string, string> };

export type PushSubscriptionLike = {
  endpoint: string;
  options: { applicationServerKey: ArrayBuffer | null };
  toJSON: () => PushJson;
  unsubscribe: () => Promise<boolean>;
};

export type PushManagerLike = {
  getSubscription: () => Promise<PushSubscriptionLike | null>;
  subscribe: (options: { userVisibleOnly: true; applicationServerKey: Uint8Array<ArrayBuffer> }) => Promise<PushSubscriptionLike>;
};

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

type Sync = { manager: PushManagerLike; fetch: Fetch; publicKey: string; timeZone: string; locale?: Locale };

const KEY_URL = "/api/push/key";

const SUBSCRIBE_URL = "/api/push/subscribe";

export function pushSupport(env: { serviceWorker: boolean; pushManager: boolean; notification: boolean; ios: boolean; standalone: boolean }): PushSupport {
  if (env.ios && !env.standalone) return "ios-install";
  return env.serviceWorker && env.pushManager && env.notification ? "supported" : "unsupported";
}

export type ReminderPrompt = "skip" | "permission" | "push";

export function reminderPrompt(env: { permission: NotificationPermission; signedIn: boolean; support: PushSupport; optedOut: boolean }): ReminderPrompt {
  if (env.permission === "denied") return "skip";
  if (env.signedIn && env.support === "supported" && !env.optedOut) return "push";
  return env.permission === "default" ? "permission" : "skip";
}

export function decodeKey(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(base64url.length / 4) * 4, "=");
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

const sameKey = (current: ArrayBuffer | null, expected: Uint8Array) => {
  if (!current || current.byteLength !== expected.length) return false;
  const bytes = new Uint8Array(current);
  return expected.every((byte, i) => bytes[i] === byte);
};

export function subscriptionBody(json: PushJson | null, timeZone: string) {
  const endpoint = json?.endpoint;
  const keys = json?.keys;
  if (typeof endpoint !== "string" || typeof keys?.p256dh !== "string" || typeof keys?.auth !== "string") return null;
  return { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth }, timeZone };
}

export async function fetchPublicKey(fetch: Fetch): Promise<string | null> {
  try {
    const res = await fetch(KEY_URL, { cache: "no-store" });
    if (res.status !== 200) return null;
    const body: unknown = await res.json();
    const key = (body as { publicKey?: unknown } | null)?.publicKey;
    return typeof key === "string" && key !== "" ? key : null;
  } catch {
    return null;
  }
}

const RELEASE_TIMEOUT_MS = 5000;

const sendJson = (fetch: Fetch, method: "POST" | "DELETE", body: unknown, signal?: AbortSignal) =>
  fetch(SUBSCRIBE_URL, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });

async function currentSubscription({ manager, publicKey }: Sync, create: boolean) {
  const key = decodeKey(publicKey);
  const existing = await manager.getSubscription();
  if (existing && sameKey(existing.options.applicationServerKey, key)) return existing;
  if (!existing && !create) return null;
  await existing?.unsubscribe();
  return manager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
}

async function send(sync: Sync, subscription: PushSubscriptionLike): Promise<PushResult> {
  const body = subscriptionBody(subscription.toJSON(), sync.timeZone);
  if (!body) return "failed";
  const res = await sendJson(sync.fetch, "POST", sync.locale ? { ...body, locale: sync.locale } : body);
  if (res.ok) return "enabled";
  return res.status === 503 ? "unconfigured" : "failed";
}

export async function enablePush(sync: Sync & { permission: Promise<NotificationPermission> }): Promise<PushResult> {
  if ((await sync.permission.catch(() => "denied")) !== "granted") return "denied";
  let subscription: PushSubscriptionLike | null = null;
  try {
    subscription = await currentSubscription(sync, true);
    const result = subscription ? await send(sync, subscription) : "failed";
    if (result !== "enabled") await subscription?.unsubscribe();
    return result;
  } catch {
    await subscription?.unsubscribe().catch(() => false);
    return "failed";
  }
}

export async function refreshPush(sync: Sync): Promise<PushResult | "skipped"> {
  try {
    const subscription = await currentSubscription(sync, false);
    return subscription ? await send(sync, subscription) : "skipped";
  } catch {
    return "failed";
  }
}

export async function disablePush({ manager, fetch, timeoutMs = RELEASE_TIMEOUT_MS }: { manager: PushManagerLike; fetch: Fetch; timeoutMs?: number }) {
  const subscription = await manager.getSubscription().catch(() => null);
  if (!subscription) return;
  await sendJson(fetch, "DELETE", { endpoint: subscription.endpoint }, AbortSignal.timeout(timeoutMs)).catch(() => undefined);
  await subscription.unsubscribe().catch(() => false);
}

export async function signOutAfter(release: () => Promise<unknown>, signOut: () => Promise<unknown>) {
  await release().catch(() => undefined);
  await signOut();
}

export function settleWithin<T, F>(promise: Promise<T>, ms: number, fallback: F): Promise<T | F> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<F>((resolve) => {
    timer = setTimeout(resolve, ms, fallback);
  });
  return Promise.race([promise.catch(() => fallback), expired]).finally(() => clearTimeout(timer));
}
