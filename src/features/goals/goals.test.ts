import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_WEEKDAYS } from "../tasks/schedule.ts";
import {
  addGoal,
  closeFinishedGoals,
  completeGoal,
  goalHistory,
  goalProgress,
  goalState,
  endsBeforeToday,
  isValidGoalDraft,
  linkableGoals,
  moveGoal,
  featuredGoal,
  progressLabel,
  removeGoal,
  reopenGoal,
  statusLabel,
  successMessage,
  timeLabel,
  updateGoal,
} from "./goals.ts";
import type { AppState, Completion, Goal, GoalClosure, GoalDraft, Task } from "../../shared/lib/types.ts";

const TODAY = "2026-11-27";
const MON = "2026-11-30";

const draft = (over: Partial<GoalDraft> = {}): GoalDraft => ({
  title: "Renda",
  start: "2026-11-01",
  end: "2026-12-31",
  featured: false,
  ...over,
});

const goal = (id: string, over: Partial<Goal> = {}): Goal => ({ id, ...draft(), completedOn: null, reopenedOn: null, closed: null, ...over });

const task = (id: string, over: Partial<Task> = {}): Task =>
  ({ id, text: id, priority: false, type: "normal", doneOn: null, goalId: null, linkedOn: null, ...over }) as Task;

const done = (taskId: string, day: string, goalId: string | null = "g", once = false): Completion => ({
  taskId,
  goalId,
  day,
  once,
});

const state = (over: Partial<AppState> = {}): AppState => ({
  tasks: [],
  goals: [],
  completions: [],
  streak: { length: 0, best: 0, totalCycles: 0, completedDays: 0, lastDay: TODAY },
  history: [],
  showDone: true,
  ...over,
});

test("goalProgress: periódica conta cada dia em que vale, do vínculo até o fim", () => {
  const g = goal("g", { start: MON, end: "2026-12-13" });
  const mwf = task("t", { type: "periodic", weekdays: [1, 3, 5], goalId: "g", linkedOn: TODAY } as Partial<Task>);
  const completions = [done("t", MON), done("t", "2026-12-02"), done("t", "2026-12-01")];
  assert.deepEqual(goalProgress(g, [mwf], completions), { done: 2, total: 6 });
});

test("goalProgress: vínculo feito depois do início conta só a partir do vínculo", () => {
  const g = goal("g", { start: "2026-11-01", end: "2026-11-30" });
  const daily = task("t", { type: "periodic", weekdays: ALL_WEEKDAYS, goalId: "g", linkedOn: TODAY } as Partial<Task>);
  assert.deepEqual(goalProgress(g, [daily], [done("t", TODAY)]), { done: 1, total: 4 });
});

test("goalProgress: a cada X dias segue o calendário da tarefa dentro do período", () => {
  const g = goal("g", { start: MON, end: "2026-12-09" });
  const every3 = task("t", { type: "interval", every: 3, start: "2026-11-29", goalId: "g", linkedOn: MON } as Partial<Task>);
  assert.deepEqual(goalProgress(g, [every3], [done("t", "2026-12-02")]), { done: 1, total: 3 });
});

test("goalProgress: normal e agendada valem uma ocorrência, mesmo depois de removidas da lista", () => {
  const g = goal("g");
  const pending = task("n", { goalId: "g", linkedOn: TODAY });
  const scheduled = task("s", { type: "scheduled", date: "2026-12-10", goalId: "g", linkedOn: TODAY } as Partial<Task>);
  const gone = done("sumiu", "2026-11-20", "g", true);
  assert.deepEqual(goalProgress(g, [pending, scheduled], [gone]), { done: 1, total: 3 });
});

test("goalProgress: ignora tarefas de outros objetivos e conclusões fora do período", () => {
  const g = goal("g", { start: MON, end: "2026-12-06" });
  const mine = task("a", { type: "periodic", weekdays: [1], goalId: "g", linkedOn: MON } as Partial<Task>);
  const other = task("b", { type: "periodic", weekdays: [1], goalId: "x", linkedOn: MON } as Partial<Task>);
  const completions = [done("a", "2026-12-07"), done("b", MON, "x"), done("x1", MON, "x", true), done("late", "2027-01-01", "g", true)];
  assert.deepEqual(goalProgress(g, [mine, other], completions), { done: 0, total: 1 });
});

test("goalState: concluído quando tudo foi feito ou marcado; não alcançado depois do fim", () => {
  const g = goal("g", { start: MON, end: "2026-12-06" });
  const t = task("t", { type: "periodic", weekdays: [1], goalId: "g", linkedOn: MON } as Partial<Task>);
  assert.equal(goalState(g, [t], [], TODAY), "active");
  assert.equal(goalState(g, [t], [done("t", MON)], TODAY), "done");
  assert.equal(goalState(g, [t], [], "2026-12-07"), "missed");
  assert.equal(goalState(g, [t], [], "2026-12-06"), "active");
  assert.equal(goalState({ ...g, completedOn: TODAY }, [t], [], "2027-01-01"), "done");
  assert.equal(goalState(g, [], [], "2027-01-01"), "missed");
});

test("progressLabel e timeLabel", () => {
  assert.equal(progressLabel({ done: 5, total: 13 }, "pt"), "5 de 13 (38%)");
  assert.equal(progressLabel({ done: 0, total: 0 }, "pt"), "Nenhuma tarefa vinculada");
  assert.equal(timeLabel(goal("g", { start: "2026-12-01" }), TODAY, "pt"), "Começa em 4 dias");
  assert.equal(timeLabel(goal("g", { start: "2026-11-28" }), TODAY, "pt"), "Começa amanhã");
  assert.equal(timeLabel(goal("g", { end: "2026-12-31" }), TODAY, "pt"), "Faltam 34 dias");
  assert.equal(timeLabel(goal("g", { end: "2026-11-28" }), TODAY, "pt"), "Falta 1 dia");
  assert.equal(timeLabel(goal("g", { end: TODAY }), TODAY, "pt"), "Termina hoje");
  assert.equal(timeLabel(goal("g", { end: "2026-11-20" }), TODAY, "pt"), "Encerrado");
});

test("completeGoal marca com a data de hoje", () => {
  const goals = completeGoal([goal("a"), goal("b")], "a", TODAY);
  assert.deepEqual(
    goals.map((g) => g.completedOn),
    [TODAY, null],
  );
});

test("só um objetivo pode estar em destaque", () => {
  let goals = addGoal([], "a", draft({ featured: true }));
  goals = addGoal(goals, "b", draft({ featured: true }));
  assert.deepEqual(
    goals.map((g) => g.featured),
    [false, true],
  );
  goals = updateGoal(goals, "a", draft({ title: "Novo", featured: true }));
  assert.deepEqual(
    goals.map((g) => [g.title, g.featured]),
    [
      ["Novo", true],
      ["Renda", false],
    ],
  );
  assert.equal(featuredGoal(goals)?.id, "a");
  goals = updateGoal(goals, "a", draft({ featured: false }));
  assert.equal(featuredGoal(goals), null);
});

test("addGoal limpa espaços; updateGoal estende o fim e mantém a conclusão", () => {
  let goals = addGoal([], "a", draft({ title: "  Renda  " }));
  assert.deepEqual(goals[0], {
    id: "a",
    title: "Renda",
    start: "2026-11-01",
    end: "2026-12-31",
    featured: false,
    completedOn: null,
    reopenedOn: null,
    closed: null,
  });
  goals = completeGoal(goals, "a", TODAY);
  goals = updateGoal(goals, "a", draft({ end: "2027-03-31" }));
  assert.equal(goals[0].end, "2027-03-31");
  assert.equal(goals[0].completedOn, TODAY);
});

test("validação: título, início e fim obrigatórios, fim não antes do início", () => {
  assert.ok(isValidGoalDraft(draft()));
  assert.ok(isValidGoalDraft(draft({ start: TODAY, end: TODAY })));
  assert.ok(!isValidGoalDraft(draft({ title: "  " })));
  assert.ok(!isValidGoalDraft(draft({ start: "" })));
  assert.ok(!isValidGoalDraft(draft({ end: "2026-02-30" })));
  assert.ok(!isValidGoalDraft(draft({ start: "2026-12-02", end: "2026-12-01" })));
});

test("remover objetivo: tarefas vinculadas continuam, sem vínculo", () => {
  const s = state({
    goals: [goal("g1"), goal("g2")],
    tasks: [task("t1", { goalId: "g1", linkedOn: TODAY }), task("t2", { goalId: "g2", linkedOn: TODAY })],
  });
  const next = removeGoal(s, "g1");
  assert.deepEqual(
    next.goals.map((g) => g.id),
    ["g2"],
  );
  assert.deepEqual(
    next.tasks.map((t) => [t.id, t.goalId, t.linkedOn]),
    [
      ["t1", null, null],
      ["t2", "g2", TODAY],
    ],
  );
});

test("linkableGoals: objetivos em andamento, mantendo o já vinculado", () => {
  const goals = [goal("ativo"), goal("feito", { completedOn: TODAY }), goal("vencido", { end: "2026-01-01" })];
  assert.deepEqual(
    linkableGoals(goals, [], [], TODAY, null).map((g) => g.id),
    ["ativo"],
  );
  assert.deepEqual(
    linkableGoals(goals, [], [], TODAY, "feito").map((g) => g.id),
    ["ativo", "feito"],
  );
});

test("successMessage: objetivo em destaque com progresso e tempo, ou a frase padrão", () => {
  const g = goal("g", { title: "Casa", start: MON, end: "2026-12-07", featured: true });
  const t = task("t", { type: "periodic", weekdays: [1], goalId: "g", linkedOn: MON } as Partial<Task>);
  assert.deepEqual(successMessage([goal("a"), g], [t], [], TODAY, "pt"), {
    type: "goal",
    title: "Casa",
    progress: "0 de 2 (0%)",
    time: "Começa em 3 dias",
  });
  assert.deepEqual(successMessage([goal("a")], [], [], TODAY, "pt"), {
    type: "quote",
    text: "Fazer o mínimo todos os dias é melhor que fazer muito e não acabar nada.",
  });
});

test("statusLabel: concluído, não alcançado ou o tempo restante", () => {
  const g = goal("g", { end: "2026-12-31" });
  assert.equal(statusLabel("done", g, TODAY, "pt"), "Concluído");
  assert.equal(statusLabel("missed", g, TODAY, "pt"), "Não alcançado");
  assert.equal(statusLabel("active", g, TODAY, "pt"), "Faltam 34 dias");
});

test("moveGoal reordena os objetivos", () => {
  const goals = [goal("a"), goal("b", { featured: true }), goal("c")];
  assert.deepEqual(
    moveGoal(goals, "c", "a").map((g) => g.id),
    ["c", "a", "b"],
  );
});

test("goalHistory: só concluídos e não alcançados, do encerramento mais recente ao mais antigo", () => {
  const t = task("t", { type: "periodic", weekdays: [1], goalId: "auto", linkedOn: MON } as Partial<Task>);
  const n = task("n", { goalId: "once", linkedOn: "2026-11-02" });
  const goals = [
    goal("active"),
    goal("marked", { completedOn: "2026-11-20" }),
    goal("missed", { end: "2026-11-10" }),
    goal("auto", { start: MON, end: "2026-12-06" }),
    goal("once"),
  ];
  const completions = [done("t", MON, "auto"), done("n", "2026-11-03", "once", true), done("x", "2026-11-25", "once", true)];
  const history = goalHistory(goals, [t, n], completions, TODAY);
  assert.deepEqual(
    history.map((h) => [h.goal.id, h.state, h.closedOn]),
    [
      ["auto", "done", MON],
      ["once", "done", "2026-11-25"],
      ["marked", "done", "2026-11-20"],
      ["missed", "missed", "2026-11-10"],
    ],
  );
});

test("reabrir: limpa a conclusão, exige fim a partir de hoje e guarda o dia da reabertura", () => {
  const reopen = (g: Goal, end: string) => reopenGoal(state({ goals: [g] }), g.id, TODAY, end).goals[0];
  const marked = goal("a", { completedOn: "2026-11-20" });
  assert.deepEqual(reopen(marked, marked.end), { ...marked, completedOn: null, reopenedOn: TODAY });

  const missed = goal("m", { end: "2026-11-10" });
  assert.equal(reopen(missed, missed.end), missed);
  assert.equal(reopen(missed, "2026-11-26"), missed);
  assert.deepEqual(reopen(missed, TODAY), { ...missed, end: TODAY, reopenedOn: TODAY });
  const early = goal("e", { start: "2026-12-10", end: "2026-12-20", completedOn: TODAY });
  assert.equal(reopen(early, "2026-12-01"), early);
  assert.equal(reopen(missed, "fim"), missed);
  assert.equal(reopen(missed, "2026-13-01"), missed);
  const frozen = goal("f", { completedOn: "2026-11-20", closed: closure() });
  assert.deepEqual(reopen(frozen, frozen.end), { ...frozen, completedOn: null, reopenedOn: TODAY, closed: null });
  const s = state({ goals: [missed] });
  assert.equal(reopenGoal(s, "m", TODAY, "fim"), s);
});

test("reaberto com tudo feito continua em andamento até o fim e conclui sozinho depois dele", () => {
  const n = task("n", { goalId: "g", linkedOn: "2026-11-02" });
  const completions = [done("n", "2026-11-03", "g", true)];
  const reopened = goal("g", { reopenedOn: TODAY });
  assert.equal(goalState(goal("g"), [n], completions, TODAY), "done");
  assert.equal(goalState(reopened, [n], completions, TODAY), "active");
  assert.equal(goalState(reopened, [n], completions, "2027-01-01"), "done");
  assert.deepEqual(
    goalHistory([reopened], [n], completions, "2027-01-01").map((h) => [h.state, h.closedOn]),
    [["done", "2026-12-31"]],
  );
  assert.deepEqual(goalHistory([reopened], [n], completions, TODAY), []);
});

const closure = (over: Partial<GoalClosure> = {}): GoalClosure => ({
  on: "2026-11-20",
  state: "done",
  progress: { done: 3, total: 4 },
  taskIds: [],
  ...over,
});

test("objetivo encerrado usa o resultado congelado no progresso, no estado, no histórico e no vínculo", () => {
  const g = goal("g", { closed: closure({ state: "missed" }) });
  const t = task("t", { goalId: "g", linkedOn: TODAY });
  assert.deepEqual(goalProgress(g, [t], []), { done: 3, total: 4 });
  assert.equal(goalState(g, [t], [], TODAY), "missed");
  assert.deepEqual(
    goalHistory([g], [t], [], TODAY).map((h) => [h.state, h.closedOn]),
    [["missed", "2026-11-20"]],
  );
  assert.deepEqual(linkableGoals([g], [], [], TODAY, null), []);
});

test("closeFinishedGoals congela o resultado dos objetivos que acabaram de encerrar", () => {
  const tasks = [
    task("a", { goalId: "ativo", linkedOn: TODAY }),
    task("b", { goalId: "marcado", linkedOn: "2026-11-02" }),
    task("c", { type: "periodic", weekdays: [1], goalId: "vencido", linkedOn: "2026-11-02" } as Partial<Task>),
  ];
  const goals = [goal("ativo"), goal("marcado", { completedOn: "2026-11-20" }), goal("vencido", { end: "2026-11-10" })];
  const completions = [done("c", "2026-11-02", "vencido")];
  const s = closeFinishedGoals(state({ tasks, goals, completions }), TODAY);
  assert.equal(s.goals[0].closed, null);
  assert.deepEqual(s.goals[1].closed, { on: "2026-11-20", state: "done", progress: { done: 0, total: 1 }, taskIds: ["b"] });
  assert.deepEqual(s.goals[2].closed, { on: "2026-11-10", state: "missed", progress: { done: 1, total: 2 }, taskIds: ["c"] });
  assert.deepEqual(
    s.tasks.map((t) => [t.id, t.goalId, t.linkedOn]),
    [
      ["a", "ativo", TODAY],
      ["b", null, null],
      ["c", null, null],
    ],
  );
  assert.deepEqual(s.completions, completions);
  assert.equal(closeFinishedGoals(s, TODAY), s);
  const open = state({ goals: [goal("ativo")] });
  assert.equal(closeFinishedGoals(open, TODAY), open);
});

test("closeFinishedGoals: conclusão automática só congela na virada do dia, para desfazer um toque acidental", () => {
  const tasks = [task("a", { goalId: "g", linkedOn: "2026-11-02", doneOn: TODAY })];
  const completions = [done("a", TODAY, "g", true)];
  const s = closeFinishedGoals(state({ tasks, goals: [goal("g")], completions }), TODAY);
  assert.equal(s.goals[0].closed, null);
  assert.equal(s.tasks[0].goalId, "g");
  assert.equal(goalState(s.goals[0], s.tasks, s.completions, TODAY), "done");
  assert.equal(goalState(s.goals[0], s.tasks, [], TODAY), "active");
  const next = closeFinishedGoals(s, "2026-11-28");
  assert.deepEqual(next.goals[0].closed, { on: TODAY, state: "done", progress: { done: 1, total: 1 }, taskIds: ["a"] });
  assert.equal(next.tasks[0].goalId, null);
});

test("reabrir revincula as tarefas do encerramento que ainda existem e estão sem objetivo", () => {
  const g = goal("g", { completedOn: "2026-11-20", closed: closure({ taskIds: ["livre", "outro", "sumiu"] }) });
  const tasks = [task("livre"), task("outro", { goalId: "h", linkedOn: "2026-11-25" }), task("solta")];
  const s = reopenGoal(state({ goals: [g, goal("h")], tasks }), "g", TODAY, g.end);
  assert.deepEqual(
    s.tasks.map((t) => [t.id, t.goalId, t.linkedOn]),
    [
      ["livre", "g", TODAY],
      ["outro", "h", "2026-11-25"],
      ["solta", null, null],
    ],
  );
  assert.deepEqual(s.goals[0], { ...g, completedOn: null, reopenedOn: TODAY, closed: null });
});

test("ao reabrir, o progresso é recalculado: conclusões únicas continuam e recorrentes contam a partir da reabertura", () => {
  const g = goal("g", { end: "2026-11-10", closed: closure({ state: "missed", on: "2026-11-10", taskIds: ["n", "p"] }) });
  const tasks = [task("n"), task("p", { type: "periodic", weekdays: ALL_WEEKDAYS } as Partial<Task>)];
  const completions = [done("n", "2026-11-03", "g", true), done("p", "2026-11-04", "g")];
  const s = reopenGoal(state({ goals: [g], tasks, completions }), "g", TODAY, "2026-11-29");
  assert.deepEqual(goalProgress(s.goals[0], s.tasks, s.completions), { done: 1, total: 4 });
  assert.equal(goalState(s.goals[0], s.tasks, s.completions, TODAY), "active");
});

test("goalProgress: periódica com data de início conta a partir do maior entre início do objetivo, vínculo e início da tarefa", () => {
  const g = goal("g", { start: MON, end: "2026-12-13" });
  const daily = task("t", { type: "periodic", weekdays: ALL_WEEKDAYS, start: "2026-12-10", goalId: "g", linkedOn: TODAY } as Partial<Task>);
  assert.deepEqual(goalProgress(g, [daily], [done("t", "2026-12-10")]), { done: 1, total: 4 });
});

test("endsBeforeToday: avisa quando o fim escolhido já passou", () => {
  assert.ok(endsBeforeToday(draft({ end: "2026-11-26" }), TODAY));
  assert.ok(!endsBeforeToday(draft({ end: TODAY }), TODAY));
  assert.ok(!endsBeforeToday(draft({ end: "x" }), TODAY));
});

test("encerrar tira o destaque e reabrir não o devolve", () => {
  const s = closeFinishedGoals(state({ goals: [goal("g", { featured: true, completedOn: "2026-11-20" })] }), TODAY);
  assert.equal(s.goals[0].featured, false);
  assert.equal(featuredGoal(s.goals), null);
  assert.equal(successMessage(s.goals, s.tasks, s.completions, TODAY, "pt").type, "quote");
  const reopened = reopenGoal(s, "g", TODAY, "2026-12-31");
  assert.equal(reopened.goals[0].featured, false);
});

test("rótulos de objetivo em inglês e espanhol", () => {
  assert.equal(progressLabel({ done: 5, total: 13 }, "en"), "5 of 13 (38%)");
  assert.equal(progressLabel({ done: 0, total: 0 }, "en"), "No linked tasks");
  assert.equal(progressLabel({ done: 5, total: 13 }, "es"), "5 de 13 (38%)");
  assert.equal(progressLabel({ done: 0, total: 0 }, "es"), "Ninguna tarea vinculada");
  assert.equal(timeLabel(goal("g", { start: "2026-12-01" }), TODAY, "en"), "Starts in 4 days");
  assert.equal(timeLabel(goal("g", { start: "2026-11-28" }), TODAY, "en"), "Starts tomorrow");
  assert.equal(timeLabel(goal("g", { end: "2026-12-31" }), TODAY, "en"), "34 days left");
  assert.equal(timeLabel(goal("g", { end: "2026-11-28" }), TODAY, "en"), "1 day left");
  assert.equal(timeLabel(goal("g", { end: TODAY }), TODAY, "en"), "Ends today");
  assert.equal(timeLabel(goal("g", { end: "2026-11-20" }), TODAY, "en"), "Ended");
  assert.equal(timeLabel(goal("g", { start: "2026-12-01" }), TODAY, "es"), "Empieza en 4 días");
  assert.equal(timeLabel(goal("g", { end: "2026-11-28" }), TODAY, "es"), "Falta 1 día");
  assert.equal(timeLabel(goal("g", { end: "2026-12-31" }), TODAY, "es"), "Faltan 34 días");
  const g = goal("g", { end: "2026-12-31" });
  assert.equal(statusLabel("done", g, TODAY, "en"), "Completed");
  assert.equal(statusLabel("missed", g, TODAY, "es"), "No alcanzado");
});

test("successMessage: frase padrão no idioma escolhido", () => {
  assert.deepEqual(successMessage([], [], [], TODAY, "en"), {
    type: "quote",
    text: "Doing the minimum every day beats doing a lot and never finishing anything.",
  });
  assert.deepEqual(successMessage([], [], [], TODAY, "es"), {
    type: "quote",
    text: "Hacer lo mínimo todos los días es mejor que hacer mucho y no terminar nada.",
  });
  const g = goal("g", { title: "Home", start: MON, end: "2026-12-07", featured: true });
  const t = task("t", { type: "periodic", weekdays: [1], goalId: "g", linkedOn: MON } as Partial<Task>);
  assert.deepEqual(successMessage([g], [t], [], TODAY, "en"), {
    type: "goal",
    title: "Home",
    progress: "0 of 2 (0%)",
    time: "Starts in 3 days",
  });
});
