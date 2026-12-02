import type { DayKey } from "../../shared/lib/dates.ts";
import { migrateTask, validateState } from "../../shared/lib/storage.ts";
import type { AppState, Completion, DayRecord, Goal, Task, TaskType } from "../../shared/lib/types.ts";

type UserStateRow = {
  streakLength: number;
  streakBest: number;
  streakTotalCycles: number;
  streakCompletedDays: number;
  streakLastDay: string | null;
  showDone: boolean;
};

export type TaskRow = {
  id: string;
  position: number;
  text: string;
  priority: boolean;
  type: TaskType;
  weekdays: unknown;
  every: number | null;
  start: string | null;
  date: string | null;
  time: string | null;
  doneOn: string | null;
  goalId: string | null;
  linkedOn: string | null;
};

type GoalRow = {
  id: string;
  position: number;
  title: string;
  start: string;
  end: string;
  featured: boolean;
  completedOn: string | null;
  reopenedOn: string | null;
  closedOn: string | null;
  closedState: "done" | "missed" | null;
  closedDone: number | null;
  closedTotal: number | null;
  closedTaskIds: unknown;
};

type CompletionRow = { position: number } & Completion;

type StateRows = {
  user: UserStateRow;
  tasks: TaskRow[];
  goals: GoalRow[];
  completions: CompletionRow[];
  history: DayRecord[];
};

const taskRow = (t: Task, position: number): TaskRow => ({
  id: t.id,
  position,
  text: t.text,
  priority: t.priority,
  type: t.type,
  weekdays: t.type === "periodic" ? t.weekdays : null,
  every: t.type === "interval" ? t.every : null,
  start: (t.type === "periodic" || t.type === "interval") && t.start ? t.start : null,
  date: t.type === "scheduled" ? t.date : null,
  time: t.type !== "normal" && t.time ? t.time : null,
  doneOn: t.doneOn,
  goalId: t.goalId,
  linkedOn: t.linkedOn,
});

const goalRow = (g: Goal, position: number): GoalRow => ({
  id: g.id,
  position,
  title: g.title,
  start: g.start,
  end: g.end,
  featured: g.featured,
  completedOn: g.completedOn,
  reopenedOn: g.reopenedOn,
  closedOn: g.closed?.on ?? null,
  closedState: g.closed?.state ?? null,
  closedDone: g.closed?.progress.done ?? null,
  closedTotal: g.closed?.progress.total ?? null,
  closedTaskIds: g.closed?.taskIds ?? null,
});

export function stateToRows(state: AppState): StateRows {
  const { streak } = state;
  return {
    user: {
      streakLength: streak.length,
      streakBest: streak.best,
      streakTotalCycles: streak.totalCycles,
      streakCompletedDays: streak.completedDays,
      streakLastDay: streak.lastDay,
      showDone: state.showDone,
    },
    tasks: state.tasks.map(taskRow),
    goals: state.goals.map(goalRow),
    completions: state.completions.map((c, position) => ({ position, ...c })),
    history: state.history.map((r) => ({ ...r })),
  };
}

const present = <K extends string>(key: K, value: unknown) => (value === null ? {} : { [key]: value });

const byPosition = <T extends { position: number }>(rows: T[]) => [...rows].sort((a, b) => a.position - b.position);

const rawTask = (r: TaskRow) => ({
  id: r.id,
  text: r.text,
  priority: r.priority,
  type: r.type,
  doneOn: r.doneOn,
  goalId: r.goalId,
  linkedOn: r.linkedOn,
  ...present("weekdays", r.weekdays),
  ...present("every", r.every),
  ...present("start", r.start),
  ...present("date", r.date),
  ...present("time", r.time),
});

const rawGoal = (r: GoalRow) => ({
  id: r.id,
  title: r.title,
  start: r.start,
  end: r.end,
  featured: r.featured,
  completedOn: r.completedOn,
  reopenedOn: r.reopenedOn,
  closed:
    r.closedOn === null
      ? null
      : { on: r.closedOn, state: r.closedState, progress: { done: r.closedDone, total: r.closedTotal }, taskIds: r.closedTaskIds },
});

export const rowsToTasks = (rows: TaskRow[]): Task[] =>
  byPosition(rows)
    .map((r) => migrateTask(rawTask(r)))
    .filter((t): t is Task => t !== null);

export function rowsToState(rows: StateRows, today: DayKey): AppState | null {
  const { user } = rows;
  return validateState(
    {
      tasks: byPosition(rows.tasks).map(rawTask),
      goals: byPosition(rows.goals).map(rawGoal),
      completions: byPosition(rows.completions).map(({ taskId, goalId, day, once }) => ({ taskId, goalId, day, once })),
      streak: {
        length: user.streakLength,
        best: user.streakBest,
        totalCycles: user.streakTotalCycles,
        completedDays: user.streakCompletedDays,
        lastDay: user.streakLastDay,
      },
      history: rows.history.map(({ day, count, done }) => ({ day, count, done })),
      showDone: user.showDone,
    },
    today,
  );
}
