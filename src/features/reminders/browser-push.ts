import { DEFAULT_LOCALE, HTML_LANG, LOCALES } from "@/i18n/locales.ts";
import { isIOS, isStandalone } from "@/shared/lib/platform.ts";
import { disablePush, enablePush, fetchPublicKey, pushSupport, refreshPush, reminderPrompt, settleWithin, type PushManagerLike } from "./push.ts";

const READY_TIMEOUT_MS = 3000;

const OPT_OUT_KEY = "nexus:push-off";

const fetcher = (url: string, init?: RequestInit) => fetch(url, init);

const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

const locale = () => LOCALES.find((l) => HTML_LANG[l] === document.documentElement.lang) ?? DEFAULT_LOCALE;

export function browserPushSupport() {
  return pushSupport({
    serviceWorker: "serviceWorker" in navigator,
    pushManager: "PushManager" in window,
    notification: "Notification" in window,
    ios: isIOS(),
    standalone: isStandalone(),
  });
}

async function pushManager(): Promise<PushManagerLike | null> {
  if (browserPushSupport() !== "supported") return null;
  const registration = await settleWithin(navigator.serviceWorker.ready, READY_TIMEOUT_MS, null);
  return (registration?.pushManager as PushManagerLike | undefined) ?? null;
}

export const loadPublicKey = () => fetchPublicKey(fetcher);

export async function pushEnabledHere() {
  if (browserPushSupport() !== "supported" || Notification.permission !== "granted") return false;
  const manager = await pushManager();
  return Boolean(manager && (await manager.getSubscription().catch(() => null)));
}

export function requestPermission(): Promise<NotificationPermission> {
  try {
    return Promise.resolve(Notification.requestPermission());
  } catch {
    return Promise.resolve("denied");
  }
}

export async function turnOnPush(publicKey: string, permission: Promise<NotificationPermission>) {
  const manager = await pushManager();
  if (!manager) return "failed" as const;
  return enablePush({ manager, fetch: fetcher, publicKey, timeZone: timeZone(), locale: locale(), permission });
}

export async function turnOffPush() {
  const manager = await pushManager();
  if (manager) await disablePush({ manager, fetch: fetcher });
}

export async function resendPush() {
  if (!(await pushEnabledHere())) return;
  const [manager, publicKey] = await Promise.all([pushManager(), loadPublicKey()]);
  if (manager && publicKey) await refreshPush({ manager, fetch: fetcher, publicKey, timeZone: timeZone(), locale: locale() });
}

export function pushOptedOut() {
  try {
    return localStorage.getItem(OPT_OUT_KEY) === "1";
  } catch {
    return false;
  }
}

export function setPushOptedOut(value: boolean) {
  try {
    if (value) localStorage.setItem(OPT_OUT_KEY, "1");
    else localStorage.removeItem(OPT_OUT_KEY);
  } catch {
    return;
  }
}

async function enableQuietly(permission: Promise<NotificationPermission>) {
  if (await pushEnabledHere()) return;
  const publicKey = await loadPublicKey();
  if (publicKey) await turnOnPush(publicKey, permission);
}

export function promptReminders(signedIn: boolean) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  const plan = reminderPrompt({ permission: Notification.permission, signedIn, support: browserPushSupport(), optedOut: pushOptedOut() });
  if (plan === "skip") return;
  const permission = requestPermission();
  if (plan === "push") enableQuietly(permission).catch(() => undefined);
}
