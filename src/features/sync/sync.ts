import type { DayKey } from "../../shared/lib/dates.ts";
import { validateState } from "../../shared/lib/storage.ts";
import type { AppState } from "../../shared/lib/types.ts";

export const SYNC_KEY = "nexus:sync";

export const SYNC_BASE_KEY = "nexus:sync-base";

export type SyncMeta = { userId: string; revision: number; dirty: boolean };

export type SyncStatus = "idle" | "syncing" | "synced" | "offline" | "error";

export type ServerState = { state: AppState | null; revision: number };

export type PullAction =
  | { type: "push"; baseRevision: number }
  | { type: "adopt"; notify: boolean }
  | { type: "reset"; revision: number }
  | { type: "ask" }
  | { type: "merge" }
  | { type: "none" };

const isRevision = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export function parseSyncMeta(raw: string | null): SyncMeta | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data)) return null;
    const { userId, revision, dirty } = data;
    if (typeof userId !== "string" || userId === "" || !isRevision(revision) || typeof dirty !== "boolean") return null;
    return { userId, revision, dirty };
  } catch {
    return null;
  }
}

export function parseServerState(value: unknown, today: DayKey): ServerState | null {
  if (!isRecord(value) || !isRevision(value.revision) || !("state" in value)) return null;
  if (value.state === null) return { state: null, revision: value.revision };
  const state = validateState(value.state, today);
  return state && { state, revision: value.revision };
}

export const hasMeaningfulData = (state: AppState) =>
  state.tasks.length > 0 ||
  state.goals.length > 0 ||
  state.completions.length > 0 ||
  state.history.length > 0 ||
  state.streak.completedDays > 0;

export const summarize = (state: AppState) => ({ tasks: state.tasks.length, goals: state.goals.length });

export function resolvePull({
  meta,
  userId,
  local,
  server,
}: {
  meta: SyncMeta | null;
  userId: string;
  local: AppState;
  server: ServerState;
}): PullAction {
  const foreign = meta !== null && meta.userId !== userId;
  if (server.state === null) {
    return foreign ? { type: "reset", revision: server.revision } : { type: "push", baseRevision: server.revision };
  }
  if (foreign) return { type: "adopt", notify: false };
  if (meta === null) {
    if (!hasMeaningfulData(local)) return { type: "adopt", notify: false };
    if (!hasMeaningfulData(server.state)) return { type: "push", baseRevision: server.revision };
    return { type: "ask" };
  }
  if (server.revision === meta.revision) return meta.dirty ? { type: "push", baseRevision: meta.revision } : { type: "none" };
  return meta.dirty ? { type: "merge" } : { type: "adopt", notify: true };
}
