import { auth } from "@/server/auth/auth";
import { stateRepo } from "@/server/db/repos.ts";
import { createStateHandlers } from "@/server/api/state.ts";

const handlers = createStateHandlers({
  getUserId: async () => (await auth())?.user?.id ?? null,
  repo: stateRepo,
});

export const GET = () => handlers.GET();

export const PUT = (request: Request) => handlers.PUT(request);
