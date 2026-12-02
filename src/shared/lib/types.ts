import type { DayKey, TimeKey } from "./dates.ts";

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Schedule =
  | { type: "normal" }
  | { type: "periodic"; weekdays: Weekday[]; start?: DayKey; time?: TimeKey }
  | { type: "interval"; every: number; start: DayKey; time?: TimeKey }
  | { type: "scheduled"; date: DayKey; time?: TimeKey };

export type TaskType = Schedule["type"];

export type TaskDraft = {
  text: string;
  priority: boolean;
  goalId: string | null;
} & Schedule;

export type Task = {
  id: string;
  doneOn: DayKey | null;
  linkedOn: DayKey | null;
} & TaskDraft;

export type GoalDraft = {
  title: string;
  start: DayKey;
  end: DayKey;
  featured: boolean;
};

export type GoalClosure = {
  on: DayKey;
  state: "done" | "missed";
  progress: GoalProgress;
  taskIds: string[];
};

export type Goal = {
  id: string;
  completedOn: DayKey | null;
  reopenedOn: DayKey | null;
  closed: GoalClosure | null;
} & GoalDraft;

export type GoalState = "active" | "done" | "missed";

export type ClosedGoal = { goal: Goal; state: GoalClosure["state"]; closedOn: DayKey };

export type GoalProgress = { done: number; total: number };

export type Completion = { taskId: string; goalId: string | null; day: DayKey; once: boolean };

export type Streak = {
  length: number;
  best: number;
  totalCycles: number;
  completedDays: number;
  lastDay: DayKey;
};

export type DayRecord = { day: DayKey; count: number; done: boolean };

export type AppState = {
  tasks: Task[];
  goals: Goal[];
  completions: Completion[];
  streak: Streak;
  history: DayRecord[];
  showDone: boolean;
};
