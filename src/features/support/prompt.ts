import { daysBetween, isDayKey, type DayKey } from "../../shared/lib/dates.ts";

export const PROMPT_KEY = "nexus:support-prompts";

export const WELCOME_KEY = "nexus:welcome";

const MILESTONES = [7, 30, 100, 365] as const;

const COOLDOWN_DAYS = 14;

export type PromptState = { welcomed: boolean; milestones: number[]; lastShown: DayKey | null };

export type Prompt = { kind: "welcome" } | { kind: "streak"; days: number };

type Context = { justRegistered: boolean; streakDays: number; today: DayKey };

const EMPTY: PromptState = { welcomed: false, milestones: [], lastShown: null };

export function pickPrompt(state: PromptState, { justRegistered, streakDays, today }: Context): Prompt | null {
  if (justRegistered && !state.welcomed) return { kind: "welcome" };
  if (state.lastShown && daysBetween(state.lastShown, today) < COOLDOWN_DAYS) return null;
  const reached = MILESTONES.filter((m) => streakDays >= m).at(-1);
  return reached && !state.milestones.includes(reached) ? { kind: "streak", days: reached } : null;
}

export function markShown(state: PromptState, prompt: Prompt, today: DayKey): PromptState {
  if (prompt.kind === "welcome") return { ...state, welcomed: true, lastShown: today };
  const passed = MILESTONES.filter((m) => m <= prompt.days);
  return { ...state, milestones: [...new Set([...state.milestones, ...passed])].sort((a, b) => a - b), lastShown: today };
}

export function parsePromptState(raw: string | null): PromptState {
  try {
    const data = JSON.parse(raw ?? "null") as Partial<Record<keyof PromptState, unknown>> | null;
    if (typeof data !== "object" || data === null) return EMPTY;
    const known = new Set<number>(MILESTONES);
    return {
      welcomed: data.welcomed === true,
      milestones: Array.isArray(data.milestones) ? data.milestones.filter((m): m is number => known.has(m as number)) : [],
      lastShown: isDayKey(data.lastShown) ? data.lastShown : null,
    };
  } catch {
    return EMPTY;
  }
}
