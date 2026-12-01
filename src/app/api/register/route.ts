import { hashPassword } from "@/server/auth/password.ts";
import { createRegisterHandler } from "@/server/api/register.ts";
import { userRepo } from "@/server/db/repos.ts";

export const POST = createRegisterHandler({ users: userRepo, hash: hashPassword });
