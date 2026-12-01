import type { DayKey } from "../../shared/lib/dates.ts";
import { isUuid } from "../../shared/lib/ids.ts";
import { validateState } from "../../shared/lib/storage.ts";
import type { AppState } from "../../shared/lib/types.ts";

export const LIMITS = {
  bodyBytes: 4_000_000,
  tasks: 1_000,
  goals: 200,
  completions: 50_000,
  history: 5_000,
  closureTaskIds: 1_000,
  text: 500,
  title: 200,
};

const MAX_INT = 2 ** 31 - 1;

const isDbCount = (value: unknown) => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= MAX_INT;

const isNullableUuid = (value: unknown) => value === null || isUuid(value);

const unique = (ids: string[]) => new Set(ids).size === ids.length;

function problem(state: AppState): string | null {
  const { tasks, goals, completions, history, streak } = state;
  if (tasks.length > LIMITS.tasks || goals.length > LIMITS.goals) return "too many items";
  if (completions.length > LIMITS.completions || history.length > LIMITS.history) return "too many records";
  if (!tasks.every((t) => isUuid(t.id)) || !unique(tasks.map((t) => t.id))) {
    return "invalid task id";
  }
  if (!goals.every((g) => isUuid(g.id)) || !unique(goals.map((g) => g.id))) return "invalid goal id";
  if (!goals.every((g) => !g.closed || (g.closed.taskIds.length <= LIMITS.closureTaskIds && g.closed.taskIds.every(isUuid)))) {
    return "invalid goal closure";
  }
  if (!completions.every((c) => isUuid(c.taskId) && isNullableUuid(c.goalId))) return "invalid completion id";
  if (tasks.some((t) => t.text.length > LIMITS.text) || goals.some((g) => g.title.length > LIMITS.title)) {
    return "text too long";
  }
  const counts = [streak.length, streak.best, streak.totalCycles, streak.completedDays, ...history.map((r) => r.count)];
  if (!counts.every(isDbCount)) return "invalid counter";
  return null;
}

type SyncPayload = { state: AppState; baseRevision: number };

export function parseSyncPayload(value: unknown, today: DayKey): SyncPayload | { error: string } {
  if (typeof value !== "object" || value === null) return { error: "invalid body" };
  const body = value as Record<string, unknown>;
  if (!isDbCount(body.baseRevision)) return { error: "invalid baseRevision" };
  const state = validateState(body.state, today);
  if (!state) return { error: "invalid state" };
  const error = problem(state);
  return error ? { error } : { state, baseRevision: body.baseRevision as number };
}
