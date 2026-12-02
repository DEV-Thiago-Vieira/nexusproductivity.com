import { addDays, type DayKey } from "../../shared/lib/dates.ts";
import type { Task } from "../../shared/lib/types.ts";
import { appliesOn, MAX_INTERVAL } from "./schedule.ts";

export function nextOccurrence(task: Task, today: DayKey): DayKey | null {
  if (task.type === "normal") return null;
  if (task.type === "scheduled") return task.date;
  const from = task.start !== undefined && task.start > today ? task.start : today;
  for (let n = 0; n <= MAX_INTERVAL; n++) {
    const day = addDays(from, n);
    if (appliesOn(task, day)) return day;
  }
  return null;
}

export function momentOf(task: Task, today: DayKey): string | null {
  if (task.type === "normal") return null;
  if (task.type !== "scheduled" && task.time === undefined) return null;
  const day = nextOccurrence(task, today);
  return day === null ? null : `${day} ${task.time ?? ""}`;
}

export function placeTask(tasks: Task[], task: Task, today: DayKey): Task[] {
  const moment = momentOf(task, today);
  if (moment === null) return [...tasks, task];
  const moments = tasks.map((t) => momentOf(t, today));
  const later = moments.findIndex((m) => m !== null && m > moment);
  const earlier = moments.findLastIndex((m) => m !== null && m <= moment);
  const at = later !== -1 ? later : earlier !== -1 ? earlier + 1 : tasks.length;
  return [...tasks.slice(0, at), task, ...tasks.slice(at)];
}
