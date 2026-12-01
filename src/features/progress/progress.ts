import type { DayKey } from "../../shared/lib/dates.ts";
import { addDays, shortDate, weekdayOf } from "../../shared/lib/dates.ts";
import { getDictionary } from "../../i18n/dictionaries/index.ts";
import type { Locale } from "../../i18n/locales.ts";
import { goalState } from "../goals/goals.ts";
import { progressView } from "./streak.ts";
import type { AppState, Completion, DayRecord } from "../../shared/lib/types.ts";

export const HEATMAP_WEEKS = 53;

export type HeatLevel = 0 | 1 | 2 | 3 | 4;

export type HeatCell = { day: DayKey; count: number; level: HeatLevel; streak: boolean | null };

type HeatmapInput = {
  history: DayRecord[];
  completions: Completion[];
  today: DayKey;
  todayDone: boolean;
  weeks?: number;
};

const levelOf = (count: number, max: number): HeatLevel =>
  count === 0 ? 0 : (Math.min(4, Math.ceil((count / max) * 4)) as HeatLevel);

export function heatmap({ history, completions, today, todayDone, weeks = HEATMAP_WEEKS }: HeatmapInput): (HeatCell | null)[][] {
  const start = addDays(today, -weekdayOf(today) - 7 * (weeks - 1));
  const records = new Map(history.map((r) => [r.day, r]));
  const counts = new Map<DayKey, number>();
  for (const c of completions) counts.set(c.day, (counts.get(c.day) ?? 0) + 1);

  const cell = (day: DayKey) => {
    const record = records.get(day);
    if (day === today) return { day, count: counts.get(day) ?? 0, streak: todayDone ? true : null };
    return { day, count: record?.count ?? counts.get(day) ?? 0, streak: record ? record.done : null };
  };

  const grid = Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = addDays(start, w * 7 + d);
      return day > today ? null : cell(day);
    }),
  );
  const max = Math.max(1, ...grid.flat().map((c) => c?.count ?? 0));
  return grid.map((week) => week.map((c) => c && { ...c, level: levelOf(c.count, max) }));
}

export type HeatShade = { tone: "streak" | "done"; level: Exclude<HeatLevel, 0> };

export function heatShade(cell: HeatCell): HeatShade | null {
  if (cell.streak) return { tone: "streak", level: Math.max(1, cell.level) as HeatShade["level"] };
  return cell.level === 0 ? null : { tone: "done", level: cell.level };
}

const STEPS: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };

export function heatmapMove(grid: (HeatCell | null)[][], day: DayKey, key: string): DayKey {
  const days = grid.flat().flatMap((c) => (c ? [c.day] : []));
  if (key === "Home") return days[0] ?? day;
  if (key === "End") return days[days.length - 1] ?? day;
  const step = STEPS[key];
  if (step === undefined) return day;
  const target = addDays(day, step);
  return days.includes(target) ? target : day;
}

const MIN_LABEL_GAP = 3;

export function monthLabels(grid: (HeatCell | null)[][], locale: Locale, from = 0): { week: number; label: string }[] {
  const months = getDictionary(locale).progress.monthsShort;
  const monthOf = (day: DayKey) => months[Number(day.slice(5, 7)) - 1];
  const labels = grid.flatMap((week, i) => {
    const first = i >= from && week.find((c) => c?.day.endsWith("-01"));
    return first ? [{ week: i, label: monthOf(first.day) }] : [];
  });
  const head = grid[from]?.[0];
  if (head && (labels[0]?.week ?? Infinity) - from >= MIN_LABEL_GAP) {
    return [{ week: from, label: monthOf(head.day) }, ...labels];
  }
  return labels;
}

export function describeDay(cell: HeatCell, locale: Locale): string {
  const t = getDictionary(locale).progress;
  const date = shortDate(cell.day, locale, true);
  const tasks = cell.count === 0 ? t.noneDone : t.tasksDone(cell.count);
  const streak = cell.streak === null ? [] : [cell.streak ? t.counted : t.notCounted];
  return [date, tasks, ...streak].join(" · ");
}

export type ProgressTotals = {
  streakDays: number;
  streakCycles: number;
  bestDays: number;
  bestCycles: number;
  totalCycles: number;
  completedDays: number;
  goalsDone: number;
};

export function progressTotals(state: AppState, today: DayKey): ProgressTotals {
  const { streakDays, streakCycles, bestDays, bestCycles, totalCycles, completedDays } = progressView(
    state.streak,
    state.tasks,
    today,
  );
  const goalsDone = state.goals.filter((g) => goalState(g, state.tasks, state.completions, today) === "done").length;
  return { streakDays, streakCycles, bestDays, bestCycles, totalCycles, completedDays, goalsDone };
}
