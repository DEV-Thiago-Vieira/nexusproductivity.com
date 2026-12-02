import { useState, useSyncExternalStore } from "react";
import { addDays, shortDate, type DayKey } from "@/shared/lib/dates.ts";
import { endsBeforeToday, goalHistory, goalProgress, isValidGoalDraft, progressLabel, statusLabel, timeLabel } from "@/features/goals/goals.ts";
import type { Locale } from "@/i18n/locales.ts";
import type { ClosedGoal, Completion, Goal, GoalDraft, GoalProgress, Task } from "@/shared/lib/types.ts";
import { useLocale, useT } from "@/i18n/provider";
import { TargetIcon, TrashIcon } from "@/shared/ui/icons";
import { DragHandle, SortableList, useSortableRow } from "@/shared/ui/sortable-list";
import { EyeToggle } from "@/shared/ui/eye-toggle";
import { historyHidden, setHistoryHidden } from "@/features/goals/history-visibility.ts";
import { CARD, ConfirmRemove, FormActions, ItemActions, ROW, RoundCheckbox, SMALL_INPUT } from "@/shared/ui/ui";

type Props = {
  goals: Goal[];
  tasks: Task[];
  completions: Completion[];
  today: DayKey;
  onAdd: (draft: GoalDraft) => void;
  onUpdate: (id: string, draft: GoalDraft) => void;
  onComplete: (id: string) => void;
  onReopen: (id: string, end: DayKey) => void;
  onRemove: (id: string) => void;
  onMove: (id: string, overId: string) => void;
};

const FORM_ROW = "px-3.5 py-3";
const INPUT =
  "h-11 w-full rounded-xl bg-stone-50 px-3.5 text-base text-stone-900 ring-1 ring-stone-200 outline-none placeholder:text-stone-400 focus:ring-2 focus:ring-stone-300";

const period = (start: DayKey, end: DayKey, locale: Locale) =>
  `${shortDate(start, locale, start.slice(0, 4) !== end.slice(0, 4))} → ${shortDate(end, locale, true)}`;

const historyListeners = new Set<() => void>();

const subscribeHistory = (listener: () => void) => {
  historyListeners.add(listener);
  return () => {
    historyListeners.delete(listener);
  };
};

function useHistoryHidden(): [boolean, () => void] {
  const hidden = useSyncExternalStore(subscribeHistory, () => historyHidden(localStorage), () => false);
  const toggle = () => {
    setHistoryHidden(localStorage, !hidden);
    historyListeners.forEach((listener) => listener());
  };
  return [hidden, toggle];
}

export function GoalsPanel({ goals, tasks, completions, today, onAdd, onUpdate, onComplete, onReopen, onRemove, onMove }: Props) {
  const [adding, setAdding] = useState(false);
  const history = goalHistory(goals, tasks, completions, today);
  const closed = new Set(history.map((h) => h.goal.id));
  const active = goals.filter((g) => !closed.has(g.id));
  const [hidden, toggleHistory] = useHistoryHidden();
  const t = useT();

  return (
    <>
      <section className="flex flex-col gap-2.5">
        <div className="flex min-h-9 items-center justify-between gap-3 px-1.5">
          <h2 className="text-[15px] font-bold tracking-tight text-stone-800">{t.goals.title}</h2>
          {!adding && (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="h-9 rounded-xl px-3 text-[13px] font-semibold text-stone-600 transition hover:bg-stone-200/50 hover:text-stone-900"
            >
              {t.goals.add}
            </button>
          )}
        </div>
        {active.length === 0 && !adding ? (
          <p className="px-1.5 text-sm leading-relaxed text-stone-400">
            {t.goals.empty}
          </p>
        ) : (
          <SortableList items={active} item="goal" onMove={onMove}>
            {adding && (
              <li className={FORM_ROW}>
                <GoalForm
                  initial={{ title: "", start: today, end: addDays(today, 30), featured: false }}
                  today={today}
                  onCancel={() => setAdding(false)}
                  onSave={(draft) => {
                    onAdd(draft);
                    setAdding(false);
                  }}
                />
              </li>
            )}
            {active.map((goal) => (
              <GoalItem
                key={goal.id}
                goal={goal}
                tasks={tasks}
                completions={completions}
                today={today}
                onComplete={() => onComplete(goal.id)}
                onUpdate={(draft) => onUpdate(goal.id, draft)}
                onRemove={() => onRemove(goal.id)}
              />
            ))}
          </SortableList>
        )}
      </section>
      {history.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <div className="flex min-h-9 items-center justify-between gap-3 px-1.5">
            <h2 className="text-[15px] font-bold tracking-tight text-stone-800">{t.goals.history}</h2>
            <EyeToggle
              shown={!hidden}
              label={hidden ? t.goals.showHistory(history.length) : t.goals.hideHistory(history.length)}
              onToggle={toggleHistory}
            />
          </div>
          {!hidden && (
            <ul className={CARD}>
              {history.map((item) => (
                <ClosedGoalItem
                  key={item.goal.id}
                  item={item}
                  tasks={tasks}
                  completions={completions}
                  today={today}
                  onReopen={(end) => onReopen(item.goal.id, end)}
                  onRemove={() => onRemove(item.goal.id)}
                />
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}

function GoalItem({
  goal,
  tasks,
  completions,
  today,
  onComplete,
  onUpdate,
  onRemove,
}: {
  goal: Goal;
  tasks: Task[];
  completions: Completion[];
  today: DayKey;
  onComplete: () => void;
  onUpdate: (draft: GoalDraft) => void;
  onRemove: () => void;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "confirm">("view");
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging, style, dragClass } = useSortableRow(goal.id, mode !== "view");
  const progress = goalProgress(goal, tasks, completions);
  const locale = useLocale();
  const t = useT();

  if (mode === "edit") {
    return (
      <li ref={setNodeRef} style={style} className={`${ROW} ${FORM_ROW}`}>
        <GoalForm
          initial={goal}
          today={today}
          onCancel={() => setMode("view")}
          onSave={(draft) => {
            onUpdate(draft);
            setMode("view");
          }}
        />
      </li>
    );
  }

  if (mode === "confirm") {
    return (
      <ConfirmRemove
        ref={setNodeRef}
        style={style}
        name={goal.title}
        detail={t.goals.removeDetail}
        onCancel={() => setMode("view")}
        onConfirm={onRemove}
      />
    );
  }

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`${ROW} group relative flex items-start py-1.5 pr-1 pl-1.5 ${dragClass}`}
    >
      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-1.5">
        <RoundCheckbox checked={false} onChange={onComplete} label={t.goals.complete(goal.title)} />
        <span className="min-w-0 flex-1 py-2.5 pr-2">
          <span className="block text-base leading-6 break-words text-stone-800">{goal.title}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px]">
            {goal.featured && (
              <span className="flex items-center gap-1 font-medium text-red-600">
                <TargetIcon className="size-3.5" /> {t.common.featured}
              </span>
            )}
            <span className="text-stone-500">{timeLabel(goal, today, locale)}</span>
            <span className="text-stone-400">{period(goal.start, goal.end, locale)}</span>
          </span>
          <ProgressBar progress={progress} />
        </span>
      </label>
      <ItemActions name={goal.title} onEdit={() => setMode("edit")} onRemove={() => setMode("confirm")} />
      <DragHandle
        name={goal.title}
        setActivatorNodeRef={setActivatorNodeRef}
        attributes={attributes}
        listeners={listeners}
        isDragging={isDragging}
      />
    </li>
  );
}

function ProgressBar({ progress, done = false }: { progress: GoalProgress; done?: boolean }) {
  const locale = useLocale();
  const percent = progress.total > 0 ? (progress.done / progress.total) * 100 : 0;
  return (
    <span className="mt-2 flex items-center gap-2.5">
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200" aria-hidden>
        <span
          className={`block h-full rounded-full transition-[width] duration-500 ${done ? "bg-emerald-500" : "bg-red-500"}`}
          style={{ width: `${percent}%` }}
        />
      </span>
      <span className="shrink-0 text-[13px] text-stone-500 tabular-nums">{progressLabel(progress, locale)}</span>
    </span>
  );
}

function ClosedGoalItem({
  item,
  tasks,
  completions,
  today,
  onReopen,
  onRemove,
}: {
  item: ClosedGoal;
  tasks: Task[];
  completions: Completion[];
  today: DayKey;
  onReopen: (end: DayKey) => void;
  onRemove: () => void;
}) {
  const { goal, state, closedOn } = item;
  const [mode, setMode] = useState<"view" | "reopen" | "confirm">("view");
  const [end, setEnd] = useState(() => addDays(today, 30));
  const done = state === "done";
  const locale = useLocale();
  const t = useT();

  if (mode === "confirm") {
    return (
      <ConfirmRemove
        name={goal.title}
        detail={t.goals.removeDetail}
        onCancel={() => setMode("view")}
        onConfirm={onRemove}
      />
    );
  }

  if (mode === "reopen") {
    const minEnd = goal.start > today ? goal.start : today;
    return (
      <li className={`${ROW} ${FORM_ROW}`}>
        <form
          className="flex flex-col gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (end >= minEnd) onReopen(end);
          }}
          onKeyDown={(e) => e.key === "Escape" && setMode("view")}
        >
          <p className="text-[15px] leading-snug text-stone-700">
            {t.goals.reopen} <span className="font-semibold break-words text-stone-900">“{goal.title}”</span>
            <span className="block text-[13px] text-stone-500">{t.goals.reopenHint}</span>
          </p>
          <label className="flex items-center gap-2 text-[13px] text-stone-500">
            {t.goals.newEnd}
            <input
              type="date"
              required
              autoFocus
              min={minEnd}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className={SMALL_INPUT}
            />
          </label>
          <FormActions valid={end >= minEnd} onCancel={() => setMode("view")} submitLabel={t.goals.reopen} />
        </form>
      </li>
    );
  }

  return (
    <li className={`${ROW} group relative flex items-start py-1.5 pr-1 pl-4`}>
      <span className="min-w-0 flex-1 py-2.5 pr-2">
        <span className="block text-base leading-6 break-words text-stone-500">{goal.title}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px]">
          <span className={done ? "font-medium text-emerald-600" : "font-semibold text-red-600"}>
            {statusLabel(state, goal, today, locale)} · {shortDate(closedOn, locale, true)}
          </span>
          <span className="text-stone-400">{period(goal.start, goal.end, locale)}</span>
        </span>
        <ProgressBar progress={goalProgress(goal, tasks, completions)} done={done} />
      </span>
      <div className="flex shrink-0 items-center">
        <button
          type="button"
          onClick={() => (goal.end >= today ? onReopen(goal.end) : setMode("reopen"))}
          className="h-11 rounded-xl px-3 text-[13px] font-semibold text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
        >
          {t.goals.reopen}
        </button>
        <button
          type="button"
          onClick={() => setMode("confirm")}
          aria-label={t.common.removeItem(goal.title)}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl text-stone-400 transition hover:bg-red-50 hover:text-red-600"
        >
          <TrashIcon />
        </button>
      </div>
    </li>
  );
}

function GoalForm({
  initial,
  today,
  onCancel,
  onSave,
}: {
  initial: GoalDraft;
  today: DayKey;
  onCancel: () => void;
  onSave: (draft: GoalDraft) => void;
}) {
  const [draft, setDraft] = useState<GoalDraft>({
    title: initial.title,
    start: initial.start,
    end: initial.end,
    featured: initial.featured,
  });
  const set = (patch: Partial<GoalDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const valid = isValidGoalDraft(draft);
  const t = useT();

  return (
    <form
      className="flex flex-col gap-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSave(draft);
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
    >
      <input
        autoFocus
        value={draft.title}
        onChange={(e) => set({ title: e.target.value })}
        placeholder={t.goals.placeholder}
        aria-label={t.goals.titleLabel}
        className={INPUT}
      />
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-stone-500">
        <label className="flex items-center gap-2">
          {t.goals.start}
          <input
            type="date"
            required
            value={draft.start}
            onChange={(e) => set({ start: e.target.value })}
            className={SMALL_INPUT}
          />
        </label>
        <label className="flex items-center gap-2">
          {t.goals.end}
          <input
            type="date"
            required
            min={draft.start}
            value={draft.end}
            onChange={(e) => set({ end: e.target.value })}
            className={SMALL_INPUT}
          />
        </label>
      </div>
      <button
        type="button"
        aria-pressed={draft.featured}
        onClick={() => set({ featured: !draft.featured })}
        className={`flex h-9 items-center gap-1.5 self-start rounded-xl px-3 text-[13px] font-semibold transition ${
          draft.featured ? "bg-red-50 text-red-600" : "text-stone-400 hover:bg-stone-100 hover:text-stone-700"
        }`}
      >
        <TargetIcon className="size-4" /> {t.common.featured}
      </button>
      {valid && endsBeforeToday(draft, today) && (
        <p role="status" className="text-[13px] leading-snug text-stone-500">
          {t.goals.endsBeforeToday}
        </p>
      )}
      <FormActions valid={valid} onCancel={onCancel} />
    </form>
  );
}
