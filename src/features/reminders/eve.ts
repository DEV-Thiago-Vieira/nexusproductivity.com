import { addDays, type DayKey, type TimeKey } from "../../shared/lib/dates.ts";
import { getDictionary } from "../../i18n/dictionaries/index.ts";
import type { Locale } from "../../i18n/locales.ts";
import type { Task } from "../../shared/lib/types.ts";

export const EVE_TIME: TimeKey = "20:00";

export const EVE_TASK_ID = "00000000-0000-0000-0000-000000000000";

const LISTED = 3;

type Scheduled = Extract<Task, { type: "scheduled" }>;

const timeRank = (task: Scheduled) => task.time ?? "99:99";

export function tomorrowScheduled(tasks: Task[], today: DayKey): Scheduled[] {
  const tomorrow = addDays(today, 1);
  return tasks
    .filter((t): t is Scheduled => t.type === "scheduled" && t.date === tomorrow && t.doneOn === null)
    .map((task, index) => ({ task, index }))
    .sort((a, b) => timeRank(a.task).localeCompare(timeRank(b.task)) || a.index - b.index)
    .map(({ task }) => task);
}

export function nextEveTime(tasks: Task[], today: DayKey, now: TimeKey): TimeKey | null {
  return now < EVE_TIME && tomorrowScheduled(tasks, today).length > 0 ? EVE_TIME : null;
}

export function eveSummary(tasks: Task[], locale: Locale): { title: string; body: string } | null {
  if (tasks.length === 0) return null;
  const t = getDictionary(locale).push;
  const listed = tasks.slice(0, LISTED).map((task) => (task.type !== "normal" && task.time ? `${task.time} ${task.text}` : task.text));
  const rest = tasks.length - listed.length;
  return { title: t.eveTitle(tasks.length), body: [...listed, ...(rest > 0 ? [t.eveMore(rest)] : [])].join(" · ") };
}

export const eveTag = (day: DayKey) => `eve:${day}`;
