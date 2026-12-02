import { useState } from "react";
import type { DayKey } from "@/shared/lib/dates.ts";
import { isValidSchedule } from "@/features/tasks/schedule.ts";
import { scheduleOf } from "@/features/tasks/tasks.ts";
import type { Dictionary } from "@/i18n/dictionaries/index.ts";
import type { Task, TaskDraft } from "@/shared/lib/types.ts";
import { useT } from "@/i18n/provider";
import { GoalSelect, useCanLink } from "./link-field";
import { useReminderPrompt } from "@/features/reminders/use-reminder-prompt";
import { PriorityToggle, ScheduleFields, useScheduleDraft } from "./schedule-fields";
import { TypeToggle } from "./type-toggle";
import { FormActions } from "@/shared/ui/ui";

export const removeTaskDetail = (task: Task, t: Dictionary) =>
  task.priority ? t.tasks.removePriorityDetail : t.tasks.removeDetail;

export function TaskEditor({
  task,
  today,
  onSave,
  onCancel,
}: {
  task: Task;
  today: DayKey;
  onSave: (draft: TaskDraft) => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState(task.text);
  const [priority, setPriority] = useState(task.priority);
  const [goalId, setGoalId] = useState(task.goalId);
  const canLink = useCanLink();
  const promptReminders = useReminderPrompt();
  const t = useT();
  const draft = useScheduleDraft(today, scheduleOf(task));
  const canSave = text.trim() !== "" && isValidSchedule(draft.schedule) && !draft.issue;

  return (
    <form
      className="flex flex-col gap-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!canSave) return;
        if (draft.time) promptReminders();
        onSave({ text: text.trim(), priority, goalId, ...draft.schedule });
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
    >
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        enterKeyHint="done"
        aria-label={t.tasks.text}
        className="h-12 rounded-xl bg-stone-50 px-3.5 text-base text-stone-900 ring-1 ring-stone-200 outline-none focus:ring-2 focus:ring-stone-300"
      />
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-64 flex-1 sm:max-w-80">
          <TypeToggle value={draft.kind} onChange={draft.setKind} />
        </div>
        <PriorityToggle value={priority} onChange={setPriority} withLabel className="h-11 px-3" />
      </div>
      <ScheduleFields draft={draft} />
      {(canLink || goalId) && <GoalSelect value={goalId} onChange={setGoalId} className="self-start" />}
      <FormActions valid={canSave} onCancel={onCancel} />
    </form>
  );
}
