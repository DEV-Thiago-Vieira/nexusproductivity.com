import type { DayKey } from "../../shared/lib/dates.ts";
import { daysBetween, isDayKey, isTimeKey, shortDate, weekdayOf } from "../../shared/lib/dates.ts";
import { getDictionary } from "../../i18n/dictionaries/index.ts";
import type { Locale } from "../../i18n/locales.ts";
import type { Schedule, Task, TaskType, Weekday } from "../../shared/lib/types.ts";

export const ALL_WEEKDAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

/** Limites do "a cada X dias" (1 dia é a periódica com todos os dias marcados). */
export const MIN_INTERVAL = 2;
export const MAX_INTERVAL = 30;

/** Periódicas (dias da semana ou a cada X dias): voltam pendentes no próximo dia em que se aplicam. */
export function isRepeating(schedule: Schedule): boolean {
  return schedule.type === "periodic" || schedule.type === "interval";
}

/** Se a tarefa aparece na lista do dia `day`. */
export function appliesOn(schedule: Schedule, day: DayKey): boolean {
  switch (schedule.type) {
    case "normal":
      return true;
    case "periodic":
      return (schedule.start === undefined || day >= schedule.start) && schedule.weekdays.includes(weekdayOf(day) as Weekday);
    case "interval": {
      const n = daysBetween(schedule.start, day);
      return n >= 0 && n % schedule.every === 0;
    }
    case "scheduled":
      return schedule.date <= day;
  }
}

export function tasksForDay(tasks: Task[], day: DayKey): Task[] {
  return tasks.filter((t) => appliesOn(t, day));
}

export type ScheduledState = "upcoming" | "today" | "overdue";

/** Situação de uma agendada: do dia, atrasada (data já passou) ou futura. */
export function scheduledState(date: DayKey, today: DayKey): ScheduledState {
  if (date === today) return "today";
  return date < today ? "overdue" : "upcoming";
}

/** Liga/desliga um dia da semana, mantendo a lista ordenada. */
export function toggleWeekday(weekdays: Weekday[], day: Weekday): Weekday[] {
  return weekdays.includes(day)
    ? weekdays.filter((d) => d !== day)
    : [...weekdays, day].sort((a, b) => a - b);
}

export function isValidInterval(every: unknown): every is number {
  return Number.isInteger(every) && (every as number) >= MIN_INTERVAL && (every as number) <= MAX_INTERVAL;
}

/** Agendamento pronto para salvar (periódica sem dias ou agendada sem data não vale). */
export function isValidSchedule(schedule: Schedule): boolean {
  if (schedule.type !== "normal" && schedule.time !== undefined && !isTimeKey(schedule.time)) return false;
  switch (schedule.type) {
    case "normal":
      return true;
    case "periodic":
      return schedule.weekdays.length > 0 && (schedule.start === undefined || isDayKey(schedule.start));
    case "interval":
      return isValidInterval(schedule.every) && isDayKey(schedule.start);
    case "scheduled":
      return isDayKey(schedule.date);
  }
}

export type Kind = "normal" | "periodic" | "scheduled";

export const kindOf = (type: TaskType): Kind => (type === "interval" ? "periodic" : type);

const sameDays = (a: Weekday[], b: Weekday[]) => a.length === b.length && a.every((d, i) => d === b[i]);

type ScheduleText = ReturnType<typeof getDictionary>["schedule"];

function describeWeekdays(weekdays: Weekday[], t: ScheduleText): string {
  if (weekdays.length === 7) return t.everyDay;
  if (sameDays(weekdays, [1, 2, 3, 4, 5])) return t.weekdays;
  if (sameDays(weekdays, [0, 6])) return t.weekends;
  return weekdays.map((d) => t.weekdaysShort[d]).join(", ");
}

const sameYear = (a: DayKey, b: DayKey) => a.slice(0, 4) === b.slice(0, 4);

function describeRule(schedule: Schedule, today: DayKey, locale: Locale): string[] {
  const t = getDictionary(locale).schedule;
  const date = (day: DayKey) => shortDate(day, locale, !sameYear(day, today));
  const fromStart = (start: DayKey | undefined, always = false) =>
    start === undefined || (!always && start <= today) ? [] : [start > today ? t.from(date(start)) : t.since(date(start))];
  switch (schedule.type) {
    case "normal":
      return [t.untilDone];
    case "periodic":
      return [describeWeekdays(schedule.weekdays, t), ...fromStart(schedule.start)];
    case "interval":
      return [t.every(schedule.every), ...fromStart(schedule.start, true)];
    case "scheduled":
      return [schedule.date === today ? getDictionary(locale).common.today : date(schedule.date)];
  }
}

export function describeSchedule(schedule: Schedule, today: DayKey, locale: Locale): string {
  const time = schedule.type !== "normal" && schedule.time ? [schedule.time] : [];
  return [...describeRule(schedule, today, locale), ...time].join(" · ");
}
