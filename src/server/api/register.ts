import { z } from "zod";
import { emailSchema, passwordSchema } from "../auth/credentials.ts";
import { error, json, readJson } from "./http.ts";

export type NewUser = { name: string | null; email: string; passwordHash: string };

export type RegisterDeps = {
  users: { create: (user: NewUser) => Promise<{ id: string } | null> };
  hash: (password: string) => Promise<string>;
};

export const NAME_MAX = 100;

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .max(NAME_MAX)
    .optional()
    .transform((name) => name || null),
  email: emailSchema,
  password: passwordSchema,
});

export function createRegisterHandler({ users, hash }: RegisterDeps) {
  return async (request: Request): Promise<Response> => {
    const body = await readJson(request, 10_000);
    if ("response" in body) return body.response;
    const parsed = registerSchema.safeParse(body.value);
    if (!parsed.success) return error(400, parsed.error.issues[0]?.message ?? "invalid body");
    const { name, email, password } = parsed.data;
    const created = await users.create({ name, email, passwordHash: await hash(password) });
    return created ? json({ id: created.id }, 201) : error(409, "email already registered");
  };
}
