import { ACCOUNT_DELETE_CONFIRMATION } from "../../shared/lib/account-confirmation.ts";
import { z } from "zod";
import { error, json, readJson } from "./http.ts";
import { NAME_MAX } from "./register.ts";

export type SignInMethods = { password: boolean; google: boolean };

export type AccountDeps = {
  getUserId: () => Promise<string | null>;
  users: {
    remove: (id: string) => Promise<boolean>;
    signInMethods: (id: string) => Promise<SignInMethods | null>;
    unlinkGoogle: (id: string) => Promise<void>;
    rename: (id: string, name: string) => Promise<boolean>;
  };
};

const renameSchema = z.object({
  name: z
    .string()
    .transform((name) => name.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(1).max(NAME_MAX)),
});

const isConfirmed = (value: unknown) =>
  typeof value === "object" && value !== null && (value as { confirm?: unknown }).confirm === ACCOUNT_DELETE_CONFIRMATION;

export function createAccountHandlers({ getUserId, users }: AccountDeps) {
  return {
    async GET(): Promise<Response> {
      const userId = await getUserId();
      const methods = userId && (await users.signInMethods(userId));
      return methods ? json(methods) : error(401, "unauthorized");
    },

    async PATCH(request: Request): Promise<Response> {
      const userId = await getUserId();
      if (!userId) return error(401, "unauthorized");
      const body = await readJson(request, 1_000);
      if ("response" in body) return body.response;
      const parsed = renameSchema.safeParse(body.value);
      if (!parsed.success) return error(400, "invalid name");
      if (!(await users.rename(userId, parsed.data.name))) return error(401, "unauthorized");
      return json({ name: parsed.data.name });
    },

    async unlinkGoogle(): Promise<Response> {
      const userId = await getUserId();
      const methods = userId && (await users.signInMethods(userId));
      if (!userId || !methods) return error(401, "unauthorized");
      if (methods.google && !methods.password) return error(409, "password required");
      if (methods.google) await users.unlinkGoogle(userId);
      return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    },

    async DELETE(request: Request): Promise<Response> {
      const userId = await getUserId();
      if (!userId) return error(401, "unauthorized");
      const body = await readJson(request, 1_000);
      if ("response" in body) return body.response;
      if (!isConfirmed(body.value)) return error(400, "confirmation required");
      if (!(await users.remove(userId))) return error(401, "unauthorized");
      return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    },
  };
}
