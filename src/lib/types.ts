import type { DayKey, TimeKey } from "./dates.ts";

/** Dia da semana como em Date#getDay: 0 = domingo … 6 = sábado. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Schedule =
  /** Fica até ser concluída; removida na virada do dia em que foi concluída. */
  | { type: "normal" }
  /** Aparece só nos dias da semana escolhidos; volta pendente no próximo dia em que se aplica. */
  | { type: "periodic"; weekdays: Weekday[]; start?: DayKey; time?: TimeKey }
  /** Aparece a cada `every` dias a partir de `start` (calendário fixo); se comporta como periódica. */
  | { type: "interval"; every: number; start: DayKey; time?: TimeKey }
  /** Aparece a partir de `date` e depois se comporta como normal. */
  | { type: "scheduled"; date: DayKey; time?: TimeKey };

export type TaskType = Schedule["type"];

/** O que o usuário preenche ao criar ou editar uma tarefa. */
export type TaskDraft = {
  text: string;
  /** Prioritárias do dia decidem se o dia conta para a sequência. */
  priority: boolean;
  goalId: string | null;
} & Schedule;

export type Task = {
  id: string;
  /** Data (local) em que foi concluída; feita hoje se doneOn === hoje. */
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
  /** Dias seguidos concluídos, confirmados até o fim do dia anterior a lastDay. */
  length: number;
  /** Maior sequência já alcançada, em dias (confirmada). */
  best: number;
  /** Total acumulado de ciclos de 7 dias completos (não zera ao quebrar a sequência). */
  totalCycles: number;
  /** Total de dias feitos (confirmados). */
  completedDays: number;
  /** Primeiro dia ainda não avaliado (o dia em que o app foi aberto por último). */
  lastDay: DayKey;
};

export type DayRecord = { day: DayKey; count: number; done: boolean };

export type AppState = {
  tasks: Task[];
  goals: Goal[];
  completions: Completion[];
  streak: Streak;
  history: DayRecord[];
  /** Olhinho: mostra as concluídas riscadas (true) ou as esconde (false). */
  showDone: boolean;
};
