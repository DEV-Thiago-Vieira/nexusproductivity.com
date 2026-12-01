import type { DayKey } from "../../shared/lib/dates.ts";
import { addDays, daysBetween, isDayKey } from "../../shared/lib/dates.ts";
import { getDictionary } from "../../i18n/dictionaries/index.ts";
import type { Locale } from "../../i18n/locales.ts";
import { moveById } from "../tasks/order.ts";
import { appliesOn, isRepeating } from "../tasks/schedule.ts";
import type { AppState, ClosedGoal, Completion, Goal, GoalClosure, GoalDraft, GoalProgress, GoalState, Task } from "../../shared/lib/types.ts";

const later = (a: DayKey, b: DayKey) => (a > b ? a : b);

export function goalProgress(goal: Goal, tasks: Task[], completions: Completion[]): GoalProgress {
  if (goal.closed) return goal.closed.progress;
  const inPeriod = (day: DayKey) => day >= goal.start && day <= goal.end;
  let done = 0;
  let total = 0;
  const once = new Set<string>();
  const onceDone = new Set<string>();

  for (const c of completions) {
    if (c.once && c.goalId === goal.id && inPeriod(c.day)) {
      once.add(c.taskId);
      onceDone.add(c.taskId);
    }
  }

  for (const task of tasks) {
    if (task.goalId !== goal.id) continue;
    if (!isRepeating(task)) {
      if (task.type !== "scheduled" || task.date <= goal.end) once.add(task.id);
      continue;
    }
    const doneDays = new Set(completions.filter((c) => c.taskId === task.id).map((c) => c.day));
    for (let day = later(goal.start, task.linkedOn ?? goal.start); day <= goal.end; day = addDays(day, 1)) {
      if (!appliesOn(task, day)) continue;
      total += 1;
      if (doneDays.has(day)) done += 1;
    }
  }

  return { done: done + onceDone.size, total: total + once.size };
}

const isComplete = ({ done, total }: GoalProgress) => total > 0 && done === total;

export function goalState(goal: Goal, tasks: Task[], completions: Completion[], today: DayKey): GoalState {
  if (goal.closed) return goal.closed.state;
  if (goal.completedOn !== null) return "done";
  const ended = today > goal.end;
  if (isComplete(goalProgress(goal, tasks, completions)) && (goal.reopenedOn === null || ended)) return "done";
  return ended ? "missed" : "active";
}

function closedOn(goal: Goal, state: ClosedGoal["state"], completions: Completion[]): DayKey {
  if (goal.closed) return goal.closed.on;
  if (goal.completedOn !== null) return goal.completedOn;
  if (state === "missed" || goal.reopenedOn !== null) return goal.end;
  const days = completions.filter((c) => c.goalId === goal.id && c.day >= goal.start && c.day <= goal.end).map((c) => c.day);
  return days.reduce(later, goal.start);
}

export function goalHistory(goals: Goal[], tasks: Task[], completions: Completion[], today: DayKey): ClosedGoal[] {
  return goals
    .flatMap((goal) => {
      const state = goalState(goal, tasks, completions, today);
      return state === "active" ? [] : [{ goal, state, closedOn: closedOn(goal, state, completions) }];
    })
    .sort((a, b) => (a.closedOn < b.closedOn ? 1 : a.closedOn > b.closedOn ? -1 : 0));
}

export function closeFinishedGoals(state: AppState, today: DayKey): AppState {
  const { tasks, completions } = state;
  const closing = new Map<string, GoalClosure>();
  for (const goal of state.goals) {
    if (goal.closed) continue;
    const status = goalState(goal, tasks, completions, today);
    if (status === "active") continue;
    const on = closedOn(goal, status, completions);
    if (status === "done" && goal.completedOn === null && on >= today) continue;
    closing.set(goal.id, {
      on,
      state: status,
      progress: goalProgress(goal, tasks, completions),
      taskIds: tasks.filter((t) => t.goalId === goal.id).map((t) => t.id),
    });
  }
  if (closing.size === 0) return state;
  return {
    ...state,
    goals: state.goals.map((g) => (closing.has(g.id) ? { ...g, featured: false, closed: closing.get(g.id) ?? null } : g)),
    tasks: tasks.map((t) => (t.goalId !== null && closing.has(t.goalId) ? { ...t, goalId: null, linkedOn: null } : t)),
  };
}

export function progressLabel({ done, total }: GoalProgress, locale: Locale): string {
  const t = getDictionary(locale).goals;
  if (total === 0) return t.noTasks;
  return t.progress(done, total, Math.round((done / total) * 100));
}

export function timeLabel(goal: Goal, today: DayKey, locale: Locale): string {
  const t = getDictionary(locale).goals;
  if (today < goal.start) {
    const days = daysBetween(today, goal.start);
    return days === 1 ? t.startsTomorrow : t.startsIn(days);
  }
  if (today > goal.end) return t.ended;
  const days = daysBetween(today, goal.end);
  return days === 0 ? t.endsToday : t.daysLeft(days);
}

export function statusLabel(state: GoalState, goal: Goal, today: DayKey, locale: Locale): string {
  const t = getDictionary(locale).goals;
  if (state === "done") return t.done;
  if (state === "missed") return t.missed;
  return timeLabel(goal, today, locale);
}

export function isValidGoalDraft(draft: GoalDraft): boolean {
  return draft.title.trim() !== "" && isDayKey(draft.start) && isDayKey(draft.end) && draft.start <= draft.end;
}

export function endsBeforeToday(draft: GoalDraft, today: DayKey): boolean {
  return isDayKey(draft.end) && draft.end < today;
}

const cleanGoal = (draft: GoalDraft): GoalDraft => ({
  title: draft.title.trim(),
  start: draft.start,
  end: draft.end,
  featured: draft.featured,
});

const keepSingleFeatured = (goals: Goal[], id: string): Goal[] =>
  goals.find((g) => g.id === id)?.featured
    ? goals.map((g) => (g.id !== id && g.featured ? { ...g, featured: false } : g))
    : goals;

export function addGoal(goals: Goal[], id: string, draft: GoalDraft): Goal[] {
  return keepSingleFeatured([...goals, { id, completedOn: null, reopenedOn: null, closed: null, ...cleanGoal(draft) }], id);
}

export function updateGoal(goals: Goal[], id: string, draft: GoalDraft): Goal[] {
  return keepSingleFeatured(
    goals.map((g) => (g.id === id ? { ...g, ...cleanGoal(draft) } : g)),
    id,
  );
}

export function completeGoal(goals: Goal[], id: string, today: DayKey): Goal[] {
  return goals.map((g) => (g.id === id ? { ...g, completedOn: today } : g));
}

export function reopenGoal(state: AppState, id: string, today: DayKey, end: DayKey): AppState {
  const goal = state.goals.find((g) => g.id === id);
  if (!goal || !isDayKey(end) || end < today || end < goal.start) return state;
  const relink = new Set(goal.closed?.taskIds ?? []);
  return {
    ...state,
    goals: state.goals.map((g) => (g.id === id ? { ...g, end, completedOn: null, reopenedOn: today, closed: null } : g)),
    tasks: state.tasks.map((t) => (relink.has(t.id) && t.goalId === null ? { ...t, goalId: id, linkedOn: today } : t)),
  };
}

export function moveGoal(goals: Goal[], id: string, overId: string): Goal[] {
  return moveById(goals, id, overId);
}

export function featuredGoal(goals: Goal[]): Goal | null {
  return goals.find((g) => g.featured) ?? null;
}

export function removeGoal(state: AppState, id: string): AppState {
  return {
    ...state,
    goals: state.goals.filter((g) => g.id !== id),
    tasks: state.tasks.map((t) => (t.goalId === id ? { ...t, goalId: null, linkedOn: null } : t)),
  };
}

export function linkableGoals(
  goals: Goal[],
  tasks: Task[],
  completions: Completion[],
  today: DayKey,
  currentId: string | null,
): Goal[] {
  return goals.filter((g) => g.id === currentId || goalState(g, tasks, completions, today) === "active");
}

export type SuccessMessage = { type: "goal"; title: string; progress: string; time: string } | { type: "quote"; text: string };

export function successMessage(
  goals: Goal[],
  tasks: Task[],
  completions: Completion[],
  today: DayKey,
  locale: Locale,
): SuccessMessage {
  const goal = featuredGoal(goals);
  if (!goal) return { type: "quote", text: getDictionary(locale).goals.quote };
  return {
    type: "goal",
    title: goal.title,
    progress: progressLabel(goalProgress(goal, tasks, completions), locale),
    time: statusLabel(goalState(goal, tasks, completions, today), goal, today, locale),
  };
}
