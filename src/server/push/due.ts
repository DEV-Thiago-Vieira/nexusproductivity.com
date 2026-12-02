import type { DayKey, TimeKey } from "../../shared/lib/dates.ts";
import { remindersAt } from "../../features/reminders/reminders.ts";
import type { Task } from "../../shared/lib/types.ts";

const TIME_ZONE_MAX = 64;

const formatters = new Map<string, Intl.DateTimeFormat>();

const OPTIONS: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
};

function formatter(timeZone: string): Intl.DateTimeFormat {
  const cached = formatters.get(timeZone);
  if (cached) return cached;
  const created = new Intl.DateTimeFormat("en-US", { ...OPTIONS, timeZone });
  const zone = created.resolvedOptions().timeZone;
  const format = formatters.get(zone) ?? created;
  formatters.set(zone, format);
  return format;
}

export function canonicalTimeZone(value: unknown): string | null {
  if (typeof value !== "string" || value === "" || value.length > TIME_ZONE_MAX) return null;
  try {
    return formatter(value).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

export type MinuteKey = { day: DayKey; time: TimeKey };

export function zonedKeys(date: Date, timeZone: string): MinuteKey {
  const parts = Object.fromEntries(formatter(timeZone).formatToParts(date).map((p) => [p.type, p.value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

export function windowKeys(timeZone: string, now: Date, minutes: number): MinuteKey[] {
  const keys = new Map<string, MinuteKey>();
  for (let i = 0; i < minutes; i++) {
    const key = zonedKeys(new Date(now.getTime() - i * 60_000), timeZone);
    if (!keys.has(`${key.day} ${key.time}`)) keys.set(`${key.day} ${key.time}`, key);
  }
  return [...keys.values()];
}

export type DueReminder = { task: Task } & MinuteKey;

export const dueReminders = (tasks: Task[], keys: MinuteKey[]): DueReminder[] =>
  keys.flatMap(({ day, time }) => remindersAt(tasks, day, time).map((task) => ({ task, day, time })));
