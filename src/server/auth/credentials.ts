import { z } from "zod";

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

const PASSWORD_MIN = 8;

const PASSWORD_MAX_BYTES = 72;

export const emailSchema = z.string().max(254).transform(normalizeEmail).pipe(z.email());

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN)
  .refine((p) => new TextEncoder().encode(p).length <= PASSWORD_MAX_BYTES, `password must be at most ${PASSWORD_MAX_BYTES} bytes`);

export type AuthUser = { id: string; name: string | null; email: string; image: string | null };

export type CredentialsDeps = {
  findByEmail: (email: string) => Promise<(AuthUser & { passwordHash: string | null }) | null>;
  verify: (password: string, hash: string) => Promise<boolean>;
};

const credentialsSchema = z.object({ email: emailSchema, password: z.string().min(1).max(1024) });

export function createAuthorize({ findByEmail, verify }: CredentialsDeps) {
  return async (credentials: unknown): Promise<AuthUser | null> => {
    const parsed = credentialsSchema.safeParse(credentials);
    if (!parsed.success) return null;
    const user = await findByEmail(parsed.data.email);
    if (!user?.passwordHash || !(await verify(parsed.data.password, user.passwordHash))) return null;
    return { id: user.id, name: user.name, email: user.email, image: user.image };
  };
}
