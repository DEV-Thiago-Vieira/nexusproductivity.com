import { auth } from "@/server/auth/auth";
import { accountRepo } from "@/server/db/repos.ts";
import { createAccountHandlers } from "./account.ts";

export const accountHandlers = createAccountHandlers({
  getUserId: async () => (await auth())?.user?.id ?? null,
  users: accountRepo,
});
