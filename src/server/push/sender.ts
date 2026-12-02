import { sendNotification } from "web-push";
import type { PushPayload, SendResult, StoredSubscription } from "../api/push-dispatch.ts";

export type VapidConfig = { publicKey: string; privateKey: string; subject: string };

const filled = (value: string | undefined) => value?.trim() || null;

export function vapidConfig(env: Record<string, string | undefined>): VapidConfig | null {
  const publicKey = filled(env.VAPID_PUBLIC_KEY);
  const privateKey = filled(env.VAPID_PRIVATE_KEY);
  const subject = filled(env.VAPID_SUBJECT);
  return publicKey && privateKey && subject ? { publicKey, privateKey, subject } : null;
}

const GONE = new Set([400, 401, 403, 404, 410]);

export function failureResult(e: unknown): SendResult {
  const status = typeof e === "object" && e !== null ? (e as { statusCode?: unknown }).statusCode : undefined;
  return typeof status === "number" && GONE.has(status) ? "gone" : "failed";
}

const TTL_SECONDS = 60 * 60;

export function createSender(vapid: VapidConfig) {
  return async (subscription: StoredSubscription, payload: PushPayload): Promise<SendResult> => {
    try {
      await sendNotification(
        { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
        JSON.stringify(payload),
        { vapidDetails: vapid, TTL: TTL_SECONDS, urgency: "high", timeout: 10_000 },
      );
      return "sent";
    } catch (e) {
      return failureResult(e);
    }
  };
}
