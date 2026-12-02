import { pushHandlers } from "@/server/api/push-handlers.ts";

export const POST = (request: Request) => pushHandlers().subscribe(request);

export const DELETE = (request: Request) => pushHandlers().unsubscribe(request);
