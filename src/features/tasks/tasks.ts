import type { DayKey } from "../../shared/lib/dates.ts";
import { moveById } from "./order.ts";
import { isRepeating, kindOf, type Kind } from "./schedule.ts";
import type { AppState, Schedule, Task, TaskDraft } from "../../shared/lib/types.ts";

export function addTask(tasks: Task[], id: string, draft: TaskDraft, today: DayKey): Task[] {
  return [...tasks, { id, doneOn: null, linkedOn: draft.goalId ? today : null, ...draft }];
}

/** Atualiza texto, prioridade e agendamento; trocar o tipo limpa a conclusão. */
export function updateTask(tasks: Task[], id: string, draft: TaskDraft, today: DayKey): Task[] {
  return tasks.map((t) => {
    if (t.id !== id) return t;
    const linkedOn = draft.goalId === null ? null : draft.goalId === t.goalId ? t.linkedOn : today;
    return { id: t.id, doneOn: t.type === draft.type ? t.doneOn : null, linkedOn, ...draft };
  });
}

export function removeTask(tasks: Task[], id: string): Task[] {
  return tasks.filter((t) => t.id !== id);
}

/** Move a tarefa `id` para a posição da tarefa `overId`, mantendo a ordem das demais. */
export function moveTask(tasks: Task[], id: string, overId: string): Task[] {
  return moveById(tasks, id, overId);
}

/**
 * Alterna feita/não feita hoje, registrando a data de conclusão.
 * Periódicas voltam pendentes no próximo dia em que se aplicam;
 * normal e agendada concluídas são removidas na virada do dia (ver rollover).
 */
export function toggleTask(tasks: Task[], id: string, today: DayKey): Task[] {
  return tasks.map((t) =>
    t.id === id ? { ...t, doneOn: t.doneOn === today ? null : today } : t,
  );
}

/** Extrai só o agendamento de uma tarefa. */
export function scheduleOf(task: Task): Schedule {
  if (task.type === "normal") return { type: "normal" };
  const time = task.time === undefined ? {} : { time: task.time };
  switch (task.type) {
    case "periodic":
      return { type: "periodic", weekdays: task.weekdays, ...(task.start === undefined ? {} : { start: task.start }), ...time };
    case "interval":
      return { type: "interval", every: task.every, start: task.start, ...time };
    case "scheduled":
      return { type: "scheduled", date: task.date, ...time };
  }
}

export function toggleTaskDone(state: AppState, id: string, today: DayKey): AppState {
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return state;
  const undo = task.doneOn === today;
  return {
    ...state,
    tasks: toggleTask(state.tasks, id, today),
    completions: undo
      ? state.completions.filter((c) => !(c.taskId === id && c.day === today))
      : [...state.completions, { taskId: id, goalId: task.goalId, day: today, once: !isRepeating(task) }],
  };
}

const searchable = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

export function filterTasks(tasks: Task[], kind: Kind | "all", query: string): Task[] {
  const q = searchable(query);
  return tasks.filter((t) => (kind === "all" || kindOf(t.type) === kind) && searchable(t.text).includes(q));
}
