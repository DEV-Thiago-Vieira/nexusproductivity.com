import { accountHandlers } from "@/server/api/account-handlers.ts";

export const DELETE = () => accountHandlers.unlinkGoogle();
