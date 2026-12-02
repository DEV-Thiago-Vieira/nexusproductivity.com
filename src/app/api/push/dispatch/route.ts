import { dispatchHandler } from "@/server/api/push-handlers.ts";

export const GET = (request: Request) => dispatchHandler()(request);

export const POST = (request: Request) => dispatchHandler()(request);
