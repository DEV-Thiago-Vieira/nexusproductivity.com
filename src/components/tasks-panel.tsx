"use client";

import { useState } from "react";
import type { DayKey } from "@/lib/dates.ts";
import { describeSchedule, KIND_LABELS, kindOf, scheduledState, type Kind } from "@/lib/schedule.ts";
import { filterTasks } from "@/lib/tasks.ts";
import type { Task, TaskDraft } from "@/lib/types.ts";
import { ClockIcon, FlagIcon } from "./icons";
import { GoalBadge } from "./link-field";
import { removeTaskDetail, TaskEditor } from "./task-editor";
import { DragHandle, SortableList, useSortableRow } from "./sortable-list";
import { ConfirmRemove, ItemActions, ROW } from "./ui";

type Filter = Kind | "all";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "normal", label: "Normais" },
  { value: "periodic", label: "Periódicas" },
  { value: "scheduled", label: "Agendadas" },
];

type Props = {
  tasks: Task[];
  today: DayKey;
  onMove: (id: string, overId: string) => void;
  onUpdate: (id: string, draft: TaskDraft) => void;
  onRemove: (id: string) => void;
};

export function TasksPanel({ tasks, today, onMove, onUpdate, onRemove }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const visible = filterTasks(tasks, filter, query);

  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex min-h-9 items-baseline justify-between gap-3 px-1.5">
        <h2 className="text-[15px] font-bold tracking-tight text-stone-800">Todas as tarefas</h2>
        <span className="text-[13px] text-stone-500 tabular-nums">
          {visible.length === tasks.length ? tasks.length : `${visible.length} de ${tasks.length}`}
        </span>
      </div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar tarefa…"
        aria-label="Buscar tarefa"
        enterKeyHint="search"
        className="h-11 w-full rounded-xl bg-white px-3.5 text-base text-stone-900 ring-1 ring-stone-200 outline-none placeholder:text-stone-400 focus:ring-2 focus:ring-stone-300"
      />
      <div role="radiogroup" aria-label="Filtrar por tipo" className="flex gap-1 overflow-x-auto text-[13px]">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="radio"
            aria-checked={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={`h-8 shrink-0 rounded-lg px-2.5 font-medium transition ${
              filter === f.value ? "bg-stone-200/70 text-stone-900" : "text-stone-500 hover:text-stone-800"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="px-1.5 py-2 text-sm leading-relaxed text-stone-400">
          {tasks.length === 0 ? "Nenhuma tarefa cadastrada. Adicione uma aqui embaixo." : "Nenhuma tarefa encontrada."}
        </p>
      ) : (
        <SortableList items={visible} noun="Tarefa" onMove={onMove}>
          {visible.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              today={today}
              onUpdate={(draft) => onUpdate(task.id, draft)}
              onRemove={() => onRemove(task.id)}
            />
          ))}
        </SortableList>
      )}
    </section>
  );
}

function TaskRow({
  task,
  today,
  onUpdate,
  onRemove,
}: {
  task: Task;
  today: DayKey;
  onUpdate: (draft: TaskDraft) => void;
  onRemove: () => void;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "confirm">("view");
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging, style, dragClass } = useSortableRow(task.id, mode !== "view");
  const overdue = task.type === "scheduled" && task.doneOn === null && scheduledState(task.date, today) === "overdue";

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
        detail={removeTaskDetail(task)}
        onCancel={() => setMode("view")}
        onConfirm={onRemove}
      />
    );
  }

  return (
    <li ref={setNodeRef} style={style} className={`${ROW} group relative flex min-h-15 items-center py-1.5 pr-1 pl-4 ${dragClass}`}>
      <span className="min-w-0 flex-1 py-2 pr-2">
        <span className="block text-base leading-6 break-words text-stone-800">{task.text}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px]">
          <span className="font-medium text-stone-600">{KIND_LABELS[kindOf(task.type)]}</span>
          <span className={overdue ? "font-semibold text-red-600" : "text-stone-500"}>
            {overdue ? `Atrasada · ${describeSchedule(task, today)}` : describeSchedule(task, today)}
          </span>
          {task.type !== "normal" && task.time && (
            <span className="flex items-center gap-1 text-stone-500 tabular-nums">
              <ClockIcon className="size-3.5" /> {task.time}
            </span>
          )}
          {task.priority && (
            <span className="flex items-center gap-1 font-medium text-red-600">
              <FlagIcon className="size-3.5" /> Prioritária
            </span>
          )}
          <GoalBadge goalId={task.goalId} />
        </span>
      </span>
      <ItemActions name={task.text} onEdit={() => setMode("edit")} onRemove={() => setMode("confirm")} />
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
