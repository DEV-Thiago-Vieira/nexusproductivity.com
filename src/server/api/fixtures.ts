import type { AppState } from "../../shared/lib/types.ts";

export const TODAY = "2026-01-10";

export const ID = {
  p: "11111111-1111-4111-8111-111111111111",
  i: "22222222-2222-4222-8222-222222222222",
  s: "33333333-3333-4333-8333-333333333333",
  n: "44444444-4444-4444-8444-444444444444",
  g: "55555555-5555-4555-8555-555555555555",
  h: "66666666-6666-4666-8666-666666666666",
  gone: "77777777-7777-4777-8777-777777777777",
};

export const STATE: AppState = {
  tasks: [
    { id: ID.p, text: "Ler", priority: true, type: "periodic", weekdays: [1, 3, 5], start: "2026-01-01", time: "07:30", doneOn: "2026-01-09", goalId: ID.g, linkedOn: "2026-01-02" },
    { id: ID.i, text: "Regar", priority: false, type: "interval", every: 3, start: "2026-01-01", doneOn: null, goalId: null, linkedOn: null },
    { id: ID.s, text: "Dentista", priority: false, type: "scheduled", date: "2026-02-01", time: "14:00", doneOn: null, goalId: null, linkedOn: null },
    { id: ID.n, text: "Mercado", priority: false, type: "normal", doneOn: null, goalId: ID.g, linkedOn: "2026-01-05" },
  ],
  goals: [
    { id: ID.g, title: "Leitura", start: "2026-01-01", end: "2026-03-31", featured: true, completedOn: null, reopenedOn: "2026-01-03", closed: null },
    { id: ID.h, title: "Curso", start: "2025-10-01", end: "2025-12-31", featured: false, completedOn: "2025-12-20", reopenedOn: null, closed: { on: "2025-12-20", state: "done", progress: { done: 2, total: 3 }, taskIds: [ID.gone] } },
  ],
  completions: [
    { taskId: ID.p, goalId: ID.g, day: "2026-01-05", once: false },
    { taskId: ID.gone, goalId: null, day: "2026-01-07", once: true },
  ],
  streak: { length: 3, best: 8, totalCycles: 1, completedDays: 20, lastDay: "2026-01-09" },
  history: [
    { day: "2026-01-07", count: 1, done: true },
    { day: "2026-01-08", count: 0, done: false },
  ],
  showDone: false,
};

export const clone = <T>(value: T): T => structuredClone(value);
