import { useState } from "react";
import { formatDay, type DayKey } from "@/shared/lib/dates.ts";
import { scheduledState } from "@/features/tasks/schedule.ts";
import type { Task, TaskDraft } from "@/shared/lib/types.ts";
import { useLocale, useT } from "@/i18n/provider";
import { ClockIcon, FlagIcon } from "@/shared/ui/icons";
import { GoalBadge } from "./link-field";
import { DragHandle, useSortableRow } from "@/shared/ui/sortable-list";
import { removeTaskDetail, TaskEditor } from "./task-editor";
import { ConfirmRemove, ItemActions, ROW, RoundCheckbox, taskText } from "@/shared/ui/ui";

type Props = {
  task: Task;
  today: DayKey;
  done: boolean;
  onToggle: () => void;
  onUpdate: (draft: TaskDraft) => void;
  onRemove: () => void;
};

type Mode = "view" | "edit" | "confirm";

export function TaskItem({ task, today, done, onToggle, onUpdate, onRemove }: Props) {
  const [mode, setMode] = useState<Mode>("view");
  const t = useT();
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging, style, dragClass } = useSortableRow(task.id, mode !== "view");

  if (mode === "edit") {
    return (
      <li ref={setNodeRef} style={style} className={`${ROW} px-3.5 py-3.5`}>
        <TaskEditor
          task={task}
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
        name={task.text}
        detail={removeTaskDetail(task, t)}
        onCancel={() => setMode("view")}
        onConfirm={onRemove}
      />
    );
  }

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`${ROW} group relative flex min-h-15 items-center py-1.5 pr-1 pl-1.5 ${dragClass}`}
    >
      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 self-stretch">
        <RoundCheckbox checked={done} onChange={onToggle} label={t.tasks.complete(task.text)} />
        <span className="min-w-0 flex-1 py-2">
          <span className={taskText(done)}>
            {task.text}
          </span>
          {(task.priority || task.type !== "normal" || task.goalId) && (
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px]">
              {task.priority && (
                <span className={`flex items-center gap-1 font-medium transition-colors duration-300 ${done ? "text-stone-400" : "text-red-600"}`}>
                  <FlagIcon className="size-3.5" /> {t.common.priority}
                </span>
              )}
              {task.type !== "normal" && task.time && (
                <span className="flex items-center gap-1 text-stone-500 tabular-nums">
                  <ClockIcon className="size-3.5" /> {task.time}
                </span>
              )}
              {task.type === "scheduled" && <ScheduledDate date={task.date} today={today} done={done} />}
              <GoalBadge goalId={task.goalId} />
            </span>
          )}
        </span>
      </label>

      <ItemActions
        name={task.text}
        onEdit={() => setMode("edit")}
        onRemove={() => setMode("confirm")}
      />

      <DragHandle
        name={task.text}
        setActivatorNodeRef={setActivatorNodeRef}
        attributes={attributes}
        listeners={listeners}
        isDragging={isDragging}
      />
    </li>
  );
}

/** Dia da agendada; destaca em vermelho se a data já passou e ela não foi concluída. */
function ScheduledDate({ date, today, done }: { date: DayKey; today: DayKey; done: boolean }) {
  const locale = useLocale();
  const t = useT();
  const state = scheduledState(date, today);
  const label =
    state === "today" ? t.common.today : formatDay(date, locale, { weekday: "short", day: "numeric", month: "short" });
  const overdue = state === "overdue" && !done;
  return (
    <span className={overdue ? "font-semibold text-red-600" : "text-stone-400"}>
      {overdue ? `${t.common.overdue} · ${label}` : label}
    </span>
  );
}
