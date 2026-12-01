import { toDayKey } from "../../shared/lib/dates.ts";
import type { AppState } from "../../shared/lib/types.ts";
import { error, json, readJson } from "./http.ts";
import { LIMITS, parseSyncPayload } from "./sync-payload.ts";

type StoredState = { state: AppState | null; revision: number };

export type StateRepo = {
  load: (userId: string) => Promise<StoredState | null>;
  save: (userId: string, state: AppState, baseRevision: number) => Promise<number | null>;
};

export type StateDeps = { getUserId: () => Promise<string | null>; repo: StateRepo };

const unauthorized = () => error(401, "unauthorized");

export function createStateHandlers({ getUserId, repo }: StateDeps) {
  return {
    async GET(): Promise<Response> {
      const userId = await getUserId();
      const stored = userId && (await repo.load(userId));
      return stored ? json(stored) : unauthorized();
    },

    async PUT(request: Request): Promise<Response> {
      const userId = await getUserId();
      if (!userId) return unauthorized();
      const body = await readJson(request, LIMITS.bodyBytes);
      if ("response" in body) return body.response;
      const payload = parseSyncPayload(body.value, toDayKey(new Date()));
      if ("error" in payload) return error(400, payload.error);
      const revision = await repo.save(userId, payload.state, payload.baseRevision);
      if (revision !== null) return json({ revision });
      const current = await repo.load(userId);
      return current ? json(current, 409) : unauthorized();
    },
  };
}
