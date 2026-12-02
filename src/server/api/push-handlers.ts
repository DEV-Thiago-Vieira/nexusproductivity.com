import { auth } from "@/server/auth/auth";
import { dispatchRepo, pushRepo } from "@/server/db/repos.ts";
import { createSender, vapidConfig } from "@/server/push/sender.ts";
import { createPushHandlers } from "./push.ts";
import { createDispatchHandler } from "./push-dispatch.ts";

export const pushHandlers = () =>
  createPushHandlers({
    getUserId: async () => (await auth())?.user?.id ?? null,
    publicKey: vapidConfig(process.env)?.publicKey ?? null,
    repo: pushRepo,
  });

export function dispatchHandler() {
  const vapid = vapidConfig(process.env);
  return createDispatchHandler({ secret: process.env.CRON_SECRET, send: vapid && createSender(vapid), repo: dispatchRepo });
}
