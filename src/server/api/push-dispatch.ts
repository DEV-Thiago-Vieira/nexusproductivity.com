import { createHash, timingSafeEqual } from "node:crypto";
import type { TimeKey } from "../../shared/lib/dates.ts";
import type { Task } from "../../shared/lib/types.ts";
import { dueReminders, windowKeys, type DueReminder, type MinuteKey } from "../push/due.ts";
import { error, json } from "./http.ts";

export type StoredSubscription = { id: string; userId: string; endpoint: string; p256dh: string; auth: string; timeZone: string };

export type DeliveryKey = { subscriptionId: string; taskId: string } & MinuteKey;

export type PushPayload = { title: string; body: string; tag: string; url: string };

export type SendResult = "sent" | "gone" | "failed";

export type DispatchRepo = {
  subscriptions: () => Promise<StoredSubscription[]>;
  tasksFor: (userIds: string[], times: TimeKey[]) => Promise<Map<string, Task[]>>;
  claim: (key: DeliveryKey, at: Date, staleBefore: Date) => Promise<boolean>;
  confirm: (key: DeliveryKey, at: Date) => Promise<void>;
  release: (key: DeliveryKey) => Promise<void>;
  remove: (subscriptionId: string) => Promise<void>;
  prune: (before: Date) => Promise<void>;
};

type Sender = (subscription: StoredSubscription, payload: PushPayload) => Promise<SendResult>;

export type DispatchDeps = {
  secret: string | undefined;
  send: Sender | null;
  repo: DispatchRepo;
  now?: () => Date;
};

export const WINDOW_MINUTES = 5;

export const DISPATCH_CONCURRENCY = 5;

export const CLAIM_TTL_MS = 2 * 60_000;

const RETENTION_MS = 2 * 24 * 60 * 60_000;

const digest = (value: string) => createHash("sha256").update(value).digest();

export function isBearer(header: string | null, secret: string): boolean {
  return timingSafeEqual(digest(header ?? ""), digest(`Bearer ${secret}`));
}

export const reminderPayload = ({ task, time }: DueReminder): PushPayload => ({
  title: task.text,
  body: `Nexus · ${time}`,
  tag: `${task.id}:${time}`,
  url: "/",
});

type Totals = { sent: number; failed: number; removed: number };

type Pending = { subscription: StoredSubscription; keys: MinuteKey[] };

function windowOf(subscription: StoredSubscription, now: Date): Pending | null {
  try {
    return { subscription, keys: windowKeys(subscription.timeZone, now, WINDOW_MINUTES) };
  } catch {
    return null;
  }
}

async function eachLimited<T>(items: T[], limit: number, run: (item: T) => Promise<void>) {
  let next = 0;
  const worker = async () => {
    while (next < items.length) await run(items[next++]);
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

export function createDispatchHandler({ secret, send, repo, now = () => new Date() }: DispatchDeps) {
  async function deliver(push: Sender, subscription: StoredSubscription, due: DueReminder[], at: Date, totals: Totals) {
    const staleBefore = new Date(at.getTime() - CLAIM_TTL_MS);
    for (const reminder of due) {
      const key = { subscriptionId: subscription.id, taskId: reminder.task.id, day: reminder.day, time: reminder.time };
      if (!(await repo.claim(key, at, staleBefore))) continue;
      const result = await push(subscription, reminderPayload(reminder)).catch((): SendResult => "failed");
      if (result === "gone") {
        await repo.remove(subscription.id);
        totals.removed++;
        return;
      }
      if (result === "failed") {
        await repo.release(key);
        totals.failed++;
        continue;
      }
      await repo.confirm(key, at);
      totals.sent++;
    }
  }

  return async (request: Request): Promise<Response> => {
    const configured = secret?.trim();
    if (!configured) return error(503, "cron not configured");
    if (!isBearer(request.headers.get("authorization"), configured)) return error(401, "unauthorized");
    if (!send) return error(503, "push not configured");
    const at = now();
    const totals: Totals = { sent: 0, failed: 0, removed: 0 };
    const pending = (await repo.subscriptions()).map((s) => windowOf(s, at)).filter((p): p is Pending => p !== null);
    if (pending.length > 0) {
      const users = [...new Set(pending.map((p) => p.subscription.userId))];
      const times = [...new Set(pending.flatMap((p) => p.keys.map((k) => k.time)))];
      const tasks = await repo.tasksFor(users, times);
      await eachLimited(pending, DISPATCH_CONCURRENCY, ({ subscription, keys }) =>
        deliver(send, subscription, dueReminders(tasks.get(subscription.userId) ?? [], keys), at, totals),
      );
    }
    await repo.prune(new Date(at.getTime() - RETENTION_MS));
    return json(totals);
  };
}
