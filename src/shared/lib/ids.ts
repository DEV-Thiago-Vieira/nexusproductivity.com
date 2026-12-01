import type { AppState } from "./types.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

function fallbackUuid() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export const newId = (): string =>
  typeof crypto.randomUUID === "function" ? crypto.randomUUID() : fallbackUuid();

function idMap(generate: () => string) {
  const map = new Map<string, string>();
  return (id: string) => {
    if (isUuid(id)) return id;
    let next = map.get(id);
    if (!next) {
      next = generate();
      map.set(id, next);
    }
    return next;
  };
}

function hasLegacyIds(state: AppState) {
  return (
    state.tasks.some((t) => !isUuid(t.id) || (t.goalId !== null && !isUuid(t.goalId))) ||
    state.goals.some((g) => !isUuid(g.id) || g.closed?.taskIds.some((id) => !isUuid(id))) ||
    state.completions.some((c) => !isUuid(c.taskId) || (c.goalId !== null && !isUuid(c.goalId)))
  );
}

export function remapIds(state: AppState, generate: () => string = newId): AppState {
  if (!hasLegacyIds(state)) return state;
  const taskId = idMap(generate);
  const goalId = idMap(generate);
  const optionalGoal = (id: string | null) => (id === null ? null : goalId(id));
  return {
    ...state,
    tasks: state.tasks.map((t) => ({ ...t, id: taskId(t.id), goalId: optionalGoal(t.goalId) })),
    goals: state.goals.map((g) => ({
      ...g,
      id: goalId(g.id),
      closed: g.closed && { ...g.closed, taskIds: g.closed.taskIds.map(taskId) },
    })),
    completions: state.completions.map((c) => ({ ...c, taskId: taskId(c.taskId), goalId: optionalGoal(c.goalId) })),
  };
}
