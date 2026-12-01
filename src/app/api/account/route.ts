import { accountHandlers } from "@/server/api/account-handlers.ts";

export const GET = () => accountHandlers.GET();

export const PATCH = (request: Request) => accountHandlers.PATCH(request);

export const DELETE = (request: Request) => accountHandlers.DELETE(request);
