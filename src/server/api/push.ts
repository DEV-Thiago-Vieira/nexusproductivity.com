import { z } from "zod";
import { LOCALES, type Locale } from "../../i18n/locales.ts";
import { canonicalTimeZone } from "../push/due.ts";
import { error, json, readJson } from "./http.ts";

export type NewSubscription = { endpoint: string; p256dh: string; auth: string; timeZone: string; locale?: Locale };

export type PushRepo = {
  save: (userId: string, subscription: NewSubscription) => Promise<boolean>;
  remove: (userId: string, endpoint: string) => Promise<void>;
};

export type PushDeps = { getUserId: () => Promise<string | null>; publicKey: string | null; repo: PushRepo };

export const ENDPOINT_MAX = 2048;

const PUSH_SERVICES = ["fcm.googleapis.com", "push.services.mozilla.com", "push.apple.com", "notify.windows.com"];

const BODY_MAX = 4_000;

function isPushService(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.port !== "" || url.username !== "" || url.password !== "") return false;
    return PUSH_SERVICES.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}

const base64url = (bytes: number, check: (decoded: Buffer) => boolean = () => true) =>
  z
    .string()
    .max(256)
    .regex(/^[A-Za-z0-9_-]+={0,2}$/)
    .transform((value) => value.replace(/=+$/, ""))
    .refine((value) => {
      const decoded = Buffer.from(value, "base64url");
      return decoded.length === bytes && check(decoded);
    });

const endpointSchema = z.string().max(ENDPOINT_MAX);

const subscribeSchema = z.object({
  endpoint: endpointSchema.refine(isPushService, "unsupported push endpoint"),
  keys: z.object({
    p256dh: base64url(65, (key) => key[0] === 0x04),
    auth: base64url(16),
  }),
  timeZone: z.string().transform((value, ctx) => {
    const zone = canonicalTimeZone(value);
    if (zone === null) ctx.addIssue({ code: "custom", message: "invalid time zone" });
    return zone ?? "";
  }),
  locale: z.enum(LOCALES).optional(),
});

const unsubscribeSchema = z.object({ endpoint: z.url().max(ENDPOINT_MAX) });

const noContent = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

const notConfigured = () => error(503, "push not configured");

export function createPushHandlers({ getUserId, publicKey, repo }: PushDeps) {
  async function authorized(request: Request): Promise<{ response: Response } | { userId: string; value: unknown }> {
    if (!publicKey) return { response: notConfigured() };
    const userId = await getUserId();
    if (!userId) return { response: error(401, "unauthorized") };
    const body = await readJson(request, BODY_MAX);
    return "response" in body ? body : { userId, value: body.value };
  }

  return {
    key(): Response {
      return publicKey ? json({ publicKey }) : notConfigured();
    },

    async subscribe(request: Request): Promise<Response> {
      const input = await authorized(request);
      if ("response" in input) return input.response;
      const parsed = subscribeSchema.safeParse(input.value);
      if (!parsed.success) return error(400, "invalid subscription");
      const { endpoint, keys, timeZone, locale } = parsed.data;
      const subscription = { endpoint, p256dh: keys.p256dh, auth: keys.auth, timeZone, ...(locale ? { locale } : {}) };
      const saved = await repo.save(input.userId, subscription);
      return saved ? noContent() : error(401, "unauthorized");
    },

    async unsubscribe(request: Request): Promise<Response> {
      const input = await authorized(request);
      if ("response" in input) return input.response;
      const parsed = unsubscribeSchema.safeParse(input.value);
      if (!parsed.success) return error(400, "invalid endpoint");
      await repo.remove(input.userId, parsed.data.endpoint);
      return noContent();
    },
  };
}
