import type { DayKey } from "../../shared/lib/dates.ts";
import { validateState } from "../../shared/lib/storage.ts";
import type { AppState, Completion, DayRecord, Streak } from "../../shared/lib/types.ts";

export type MergeResult = { state: AppState; conflicts: number };

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((k) => [k, canonical((value as Record<string, unknown>)[k])]),
  );
}

export const sameValue = (a: unknown, b: unknown) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

type Keyed<T> = { kept: Map<string, T>; conflicts: number };

function mergeKeyed<T>(base: T[] | null, local: T[], server: T[], key: (item: T) => string): Keyed<T> {
  const b = new Map((base ?? []).map((item) => [key(item), item]));
  const l = new Map(local.map((item) => [key(item), item]));
  const s = new Map(server.map((item) => [key(item), item]));
  const kept = new Map<string, T>();
  let conflicts = 0;
  for (const k of new Set([...s.keys(), ...l.keys()])) {
    const [inBase, mine, theirs] = [b.get(k), l.get(k), s.get(k)];
    if (mine && theirs) {
      const localChanged = !inBase || !sameValue(mine, inBase);
      const serverChanged = !inBase || !sameValue(theirs, inBase);
      if (localChanged && serverChanged && !sameValue(mine, theirs)) conflicts++;
      kept.set(k, serverChanged || !localChanged ? theirs : mine);
      continue;
    }
    const only = (mine ?? theirs) as T;
    if (!inBase) kept.set(k, only);
    else if (!sameValue(only, inBase)) {
      kept.set(k, only);
      conflicts++;
    }
  }
  return { kept, conflicts };
}

function orderChanged(base: string[], list: string[]) {
  const present = new Set(list);
  const expected = base.filter((k) => present.has(k));
  const actual = list.filter((k) => base.includes(k));
  return expected.some((k, i) => k !== actual[i]);
}

function ordered<T extends { id: string }>(base: T[] | null, local: T[], server: T[], kept: Map<string, T>): T[] {
  const ids = (list: T[]) => list.map((item) => item.id);
  const baseIds = base ? ids(base) : [];
  const useLocal = base !== null && orderChanged(baseIds, ids(local)) && !orderChanged(baseIds, ids(server));
  const [first, second] = useLocal ? [ids(local), ids(server)] : [ids(server), ids(local)];
  const sequence = [...new Set([...first, ...second])];
  return sequence.flatMap((k) => (kept.has(k) ? [kept.get(k) as T] : []));
}

const byDay = <T extends { day: DayKey }>(items: T[], tie: (item: T) => string = () => "") =>
  [...items].sort((a, b) => (a.day === b.day ? tie(a).localeCompare(tie(b)) : a.day < b.day ? -1 : 1));

function pick<T>(base: T | undefined, local: T, server: T): T {
  if (base !== undefined && sameValue(local, base)) return server;
  if (base !== undefined && sameValue(server, base)) return local;
  return server;
}

function furthest(local: Streak, server: Streak): Streak {
  if (local.lastDay !== server.lastDay) return local.lastDay > server.lastDay ? local : server;
  return local.completedDays > server.completedDays ? local : server;
}

const completionKey = (c: Completion) => `${c.taskId}|${c.day}`;

const dayKey = (r: DayRecord) => r.day;

export function mergeStates(base: AppState | null, local: AppState, server: AppState, today: DayKey): MergeResult {
  const tasks = mergeKeyed(base?.tasks ?? null, local.tasks, server.tasks, (t) => t.id);
  const goals = mergeKeyed(base?.goals ?? null, local.goals, server.goals, (g) => g.id);
  const completions = mergeKeyed(base?.completions ?? null, local.completions, server.completions, completionKey);
  const history = mergeKeyed(base?.history ?? null, local.history, server.history, dayKey);

  const streak =
    base && sameValue(local.streak, base.streak)
      ? server.streak
      : base && sameValue(server.streak, base.streak)
        ? local.streak
        : furthest(local.streak, server.streak);

  const merged: AppState = {
    tasks: ordered(base?.tasks ?? null, local.tasks, server.tasks, tasks.kept),
    goals: ordered(base?.goals ?? null, local.goals, server.goals, goals.kept),
    completions: byDay([...completions.kept.values()], (c) => c.taskId),
    history: byDay([...history.kept.values()]),
    streak,
    showDone: pick(base?.showDone, local.showDone, server.showDone),
  };

  return { state: validateState(merged, today) ?? server, conflicts: tasks.conflicts + goals.conflicts };
}
