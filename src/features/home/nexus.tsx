"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { formatDay, msUntilNextMidnight, toDayKey, type DayKey } from "@/shared/lib/dates.ts";
import {
  addGoal,
  closeFinishedGoals,
  completeGoal,
  moveGoal,
  removeGoal,
  reopenGoal,
  successMessage,
  updateGoal,
  type SuccessMessage,
} from "@/features/goals/goals.ts";
import { heatmap, progressTotals } from "@/features/progress/progress.ts";
import { firstName } from "@/shared/lib/greeting.ts";
import { newId, remapIds } from "@/shared/lib/ids.ts";
import { loadState, saveState } from "@/shared/lib/storage.ts";
import { isKeyboardOpen, trackViewport, type ViewportSize } from "@/shared/lib/viewport.ts";
import { isRepeating, tasksForDay } from "@/features/tasks/schedule.ts";
import { dayStatus, progressView, rollover } from "@/features/progress/streak.ts";
import { addTask, moveTask, removeTask, toggleTaskDone, updateTask } from "@/features/tasks/tasks.ts";
import type { AppState, Goal, Task, TaskDraft } from "@/shared/lib/types.ts";
import { AccountButton, AnonymousNotice, SettingsButton, SyncConflictDialog, SyncToast } from "@/features/account/account";
import { CheckIcon, EyeIcon, EyeOffIcon, FlagIcon, TargetIcon } from "@/shared/ui/icons";
import { BottomNav, type Tab } from "@/shared/ui/bottom-nav";
import { GoalsPanel } from "@/features/goals/goals-panel";
import { useLocale, useT } from "@/i18n/provider";
import { AllDoneIllustration, EmptyIllustration } from "@/shared/ui/illustrations";
import { SupportButton } from "@/features/support/support-links";
import { SupportPrompt } from "@/features/support/support-prompt";
import { InstallPrompt } from "@/shared/ui/install-prompt";
import { LinksProvider } from "@/features/tasks/link-field";
import { Progress } from "@/features/progress/progress-bar";
import { ProgressPanel } from "@/features/progress/progress-panel";
import { useReminders } from "@/features/reminders/use-reminders";
import { TaskForm } from "@/features/tasks/task-form";
import { TaskList } from "@/features/tasks/task-list";
import { ALL_TASKS, TasksPanel } from "@/features/tasks/tasks-panel";
import { useSync } from "@/features/sync/use-sync";

const noopSubscribe = () => () => {};

/** false no servidor e na hidratação; true depois, no cliente. */
function useIsClient() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/** Dia local atual; atualiza à meia-noite e quando a aba volta a ficar visível. */
function useToday() {
  const [today, setToday] = useState(() => toDayKey(new Date()));

  useEffect(() => {
    let timer: number | undefined;
    const update = () => {
      setToday(toDayKey(new Date()));
      window.clearTimeout(timer);
      timer = window.setTimeout(update, msUntilNextMidnight(new Date()) + 500);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") update();
    };
    timer = window.setTimeout(update, msUntilNextMidnight(new Date()) + 500);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", update);
    };
  }, []);

  return today;
}

const MAIN =
  "mx-auto flex w-full max-w-xl flex-1 flex-col gap-7 px-4 pt-6 pb-[calc(var(--footer-height,calc(4rem+env(safe-area-inset-bottom)))+2rem)]";

const FOOTER_VAR = "--footer-height";

const setHeightVar = (name: string, el: HTMLElement) =>
  document.documentElement.style.setProperty(name, `${el.offsetHeight}px`);

function useHeightVar<T extends HTMLElement>(name: string) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => setHeightVar(name, el));
    observer.observe(el, { box: "border-box" });
    return () => {
      observer.disconnect();
      root.style.removeProperty(name);
    };
  }, [name]);
  return ref;
}

function useKeyboardOpen() {
  const [size, setSize] = useState<ViewportSize | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setSize((prev) => trackViewport(prev, vv.width, vv.height));
    update();
    vv.addEventListener("resize", update);
    return () => vv.removeEventListener("resize", update);
  }, []);
  return isKeyboardOpen(size);
}

const settle = (state: AppState, today: DayKey) => closeFinishedGoals(rollover(state, today), today);

export function Nexus() {
  const isClient = useIsClient();
  if (isClient) return <App />;
  return (
    <>
      <Progress view={null} title="Nexus" />
      <main className={MAIN}>
        <div className="h-44 animate-pulse rounded-[1.25rem] bg-white ring-1 ring-stone-200/60" />
      </main>
    </>
  );
}

function App() {
  const today = useToday();
  const locale = useLocale();
  const t = useT();
  const [state, setRawState] = useState<AppState>(() => settle(remapIds(loadState(today)), today));
  const setState = (fn: (s: AppState) => AppState) => setRawState((s) => closeFinishedGoals(fn(s), today));
  const replaceState = useCallback(
    (next: AppState) => {
      const settled = settle(remapIds(next), today);
      setRawState(settled);
      return settled;
    },
    [today],
  );

  // Virada de dia com o app aberto: fecha o dia anterior.
  if (state.streak.lastDay < today) setRawState(settle(state, today));

  useEffect(() => saveState(state), [state]);
  useReminders(state.tasks, today);
  const sync = useSync(state, replaceState, today);

  const [tab, setTab] = useState<Tab>("today");
  const [tasksView, setTasksView] = useState(ALL_TASKS);
  const scrollByTab = useRef<Partial<Record<Tab, number>>>({});
  const changeTab = (next: Tab) => {
    if (next === tab) return;
    scrollByTab.current[tab] = window.scrollY;
    setTab(next);
  };
  const footer = useHeightVar<HTMLDivElement>(FOOTER_VAR);
  useLayoutEffect(() => {
    if (footer.current) setHeightVar(FOOTER_VAR, footer.current);
    window.scrollTo({ top: scrollByTab.current[tab] ?? 0, behavior: "instant" });
  }, [tab, footer]);
  const header = useHeightVar<HTMLElement>("--header-height");
  const [typing, setTyping] = useState(false);
  const keyboardOpen = useKeyboardOpen();

  const setTasks = (fn: (tasks: Task[]) => Task[]) => setState((s) => ({ ...s, tasks: fn(s.tasks) }));
  const setGoals = (fn: (goals: Goal[]) => Goal[]) => setState((s) => ({ ...s, goals: fn(s.goals) }));

  const view = progressView(state.streak, state.tasks, today);
  const dateLabel = formatDay(today, locale, { weekday: "long", day: "numeric", month: "long" });

  const listProps = {
    today,
    onMove: (id: string, overId: string) => setTasks((ts) => moveTask(ts, id, overId)),
    onToggle: (id: string) => setState((s) => toggleTaskDone(s, id, today)),
    onUpdate: (id: string, draft: TaskDraft) => setTasks((ts) => updateTask(ts, id, draft, today)),
    onRemove: (id: string) => setTasks((ts) => removeTask(ts, id)),
  };

  // Só o que vale para hoje: periódicas do dia e agendadas já liberadas.
  const todays = tasksForDay(state.tasks, today);
  const total = todays.length;
  const doneCount = todays.filter((task) => task.doneOn === today).length;
  const allDone = total > 0 && doneCount === total;
  const visible = state.showDone ? todays : todays.filter((task) => task.doneOn !== today);

  const priority = todays.filter((task) => task.priority);
  const priorityDone = priority.filter((task) => task.doneOn === today).length;
  const dayDone = dayStatus(state.tasks, today) === "done";
  const withForm = tab === "today" || tab === "tasks";

  return (
    <LinksProvider value={{ goals: state.goals, tasks: state.tasks, completions: state.completions, today }}>
      <Progress
        ref={header}
        view={view}
        title={sync.user ? t.header.greeting(firstName(sync.user.name)) : "Nexus"}
        dateLabel={dateLabel}
        actions={
          <>
            <SupportButton />
            {sync.user ? (
              <AccountButton
                user={sync.user}
                status={sync.status}
                hasPendingChanges={sync.hasPendingChanges}
                onLogout={sync.logout}
              />
            ) : (
              <SettingsButton />
            )}
          </>
        }
      />
      <main className={MAIN}>
        {sync.authStatus === "unauthenticated" && !sync.linked && <AnonymousNotice />}
        {tab === "tasks" ? (
          <TasksPanel
            view={tasksView}
            onViewChange={setTasksView}
            tasks={state.tasks}
            today={today}
            onMove={listProps.onMove}
            onUpdate={listProps.onUpdate}
            onRemove={listProps.onRemove}
          />
        ) : tab === "goals" ? (
          <GoalsPanel
            goals={state.goals}
            tasks={state.tasks}
            completions={state.completions}
            today={today}
            onAdd={(draft) => setGoals((gs) => addGoal(gs, newId(), draft))}
            onUpdate={(id, draft) => setGoals((gs) => updateGoal(gs, id, draft))}
            onComplete={(id) => setGoals((gs) => completeGoal(gs, id, today))}
            onReopen={(id, end) => setState((s) => reopenGoal(s, id, today, end))}
            onRemove={(id) => setState((s) => removeGoal(s, id))}
            onMove={(id, overId) => setGoals((gs) => moveGoal(gs, id, overId))}
          />
        ) : tab === "progress" ? (
          <ProgressPanel
            totals={progressTotals(state, today)}
            grid={heatmap({ history: state.history, completions: state.completions, today, todayDone: dayDone })}
          />
        ) : (
          <>
            <InstallPrompt />
            <SupportPrompt streakDays={view.streakDays} today={today} />
            {total === 0 ? (
              <EmptyState />
            ) : (
              <>
                {(doneCount > 0 || priority.length > 0) && (
                  <div className="-mb-4 -mt-2 flex min-h-10 items-center justify-between gap-3 pl-1.5">
                    <DayStatusLabel done={dayDone} priorityDone={priorityDone} priorityTotal={priority.length} />
                    {doneCount > 0 && (
                      <EyeToggle showDone={state.showDone} doneCount={doneCount} onToggle={() => setState((s) => ({ ...s, showDone: !s.showDone }))} />
                    )}
                  </div>
                )}

                {allDone && (
                  <AllDone
                    streakDays={view.streakDays}
                    message={successMessage(state.goals, state.tasks, state.completions, today, locale)}
                    compact={visible.length > 0}
                  />
                )}

                <TaskList title={t.kindsPlural.periodic} tasks={visible.filter(isRepeating)} {...listProps} />
                <TaskList title={t.kindsPlural.scheduled} tasks={visible.filter((task) => task.type === "scheduled")} {...listProps} />
                <TaskList title={t.kindsPlural.normal} tasks={visible.filter((task) => task.type === "normal")} {...listProps} />
              </>
            )}
          </>
        )}
      </main>
      <div ref={footer} className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200/60 bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg">
        <div
          hidden={!withForm}
          onFocus={() => setTyping(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setTyping(false);
          }}
        >
          <TaskForm today={today} onAdd={(draft) => setTasks((ts) => addTask(ts, newId(), draft, today))} />
        </div>
        <BottomNav value={tab} onChange={changeTab} hideOnTouch={typing && keyboardOpen && withForm} />
      </div>
      <SyncToast notice={sync.notice} onClose={sync.dismissNotice} />
      {sync.conflict && <SyncConflictDialog conflict={sync.conflict} onResolve={sync.resolveConflict} />}
    </LinksProvider>
  );
}

function EyeToggle({
  showDone,
  doneCount,
  onToggle,
}: {
  showDone: boolean;
  doneCount: number;
  onToggle: () => void;
}) {
  const t = useT();
  return (
    <button
      type="button"
      aria-pressed={!showDone}
      onClick={onToggle}
      className="ml-auto flex h-10 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium text-stone-500 transition hover:bg-stone-200/50 hover:text-stone-800"
    >
      {showDone ? <EyeIcon /> : <EyeOffIcon />}
      {showDone ? t.today.hideDone(doneCount) : t.today.showDone(doneCount)}
    </button>
  );
}

/** O que falta para o dia contar na sequência. */
function DayStatusLabel({ done, priorityDone, priorityTotal }: { done: boolean; priorityDone: number; priorityTotal: number }) {
  const t = useT();
  if (done) {
    return (
      <span className="flex items-center gap-1 text-[13px] font-semibold text-emerald-600">
        <CheckIcon className="size-3.5" /> {t.today.streakSecured}
      </span>
    );
  }
  if (priorityTotal === 0) return null;
  return (
    <span className="flex items-center gap-1 text-[13px] text-stone-500">
      <FlagIcon className="size-3.5 text-red-600" />
      {t.today.priorityProgress(priorityDone, priorityTotal)}
    </span>
  );
}

function AllDone({ streakDays, message, compact }: { streakDays: number; message: SuccessMessage; compact: boolean }) {
  const t = useT();
  return (
    <section
      aria-live="polite"
      className={`flex items-center rounded-[1.25rem] bg-white text-center ring-1 ring-emerald-100 motion-safe:animate-rise ${
        compact ? "gap-4 p-4 text-left" : "my-auto flex-col gap-3 px-6 py-10"
      }`}
    >
      <AllDoneIllustration className={compact ? "w-20 shrink-0" : "w-44"} />
      <div>
        <p className={`font-bold tracking-tight text-stone-900 ${compact ? "text-base" : "text-xl"}`}>
          {t.today.allDone}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-stone-500">
          {streakDays > 0 ? (
            <>
              {t.today.streakBefore} <span className="font-semibold text-red-600">{t.common.days(streakDays)}</span>
              {t.today.streakAfter}
            </>
          ) : (
            t.today.goodJob
          )}
        </p>
        {message.type === "goal" ? (
          <p className={`mt-3 flex flex-col gap-0.5 text-sm ${compact ? "" : "items-center"}`}>
            <span className="flex items-center gap-1 text-[13px] font-medium text-red-600">
              <TargetIcon className="size-3.5" /> {t.today.featuredGoal}
            </span>
            <span className="font-semibold text-stone-900">{message.title}</span>
            <span className="text-[13px] text-stone-500">
              {message.progress} · {message.time}
            </span>
          </p>
        ) : (
          <p className="mt-3 text-sm leading-relaxed text-stone-500 italic">“{message.text}”</p>
        )}
      </div>
    </section>
  );
}

function EmptyState() {
  const t = useT();
  return (
    <section className="my-auto flex flex-col items-center gap-3 px-6 py-10 text-center motion-safe:animate-rise">
      <EmptyIllustration className="w-44" />
      <p className="text-xl font-bold tracking-tight text-stone-900">{t.today.emptyTitle}</p>
      <p className="max-w-72 text-sm leading-relaxed text-stone-500">
        {t.today.emptyBefore} <span className="font-semibold text-red-600">{t.today.emptyHighlight}</span>{" "}
        {t.today.emptyAfter}
      </p>
    </section>
  );
}
