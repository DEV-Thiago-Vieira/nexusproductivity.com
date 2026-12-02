import { useEffect, useState } from "react";
import { type DayKey, addDays, toTimeKey, weekdayNames } from "@/shared/lib/dates.ts";
import { ALL_WEEKDAYS, kindOf, MAX_INTERVAL, MIN_INTERVAL, firstDayOf, pastIssue, toggleWeekday, type Kind } from "@/features/tasks/schedule.ts";
import type { Schedule, Weekday } from "@/shared/lib/types.ts";
import { useLocale, useT } from "@/i18n/provider";
import { FlagIcon } from "@/shared/ui/icons";
import { ALERT, SMALL_INPUT } from "@/shared/ui/ui";

export type PeriodicMode = "weekdays" | "interval";

const CLOCK_MS = 15_000;

function useClock() {
  const [now, setNow] = useState(() => toTimeKey(new Date()));
  useEffect(() => {
    const timer = window.setInterval(() => setNow(toTimeKey(new Date())), CLOCK_MS);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export function useScheduleDraft(today: DayKey, saved?: Schedule) {
  const initial: Schedule = saved ?? { type: "normal" };
  const now = useClock();
  const [kind, setKind] = useState<Kind>(kindOf(initial.type));
  const [mode, setMode] = useState<PeriodicMode>(initial.type === "interval" ? "interval" : "weekdays");
  const [weekdays, setWeekdays] = useState<Weekday[]>(
    initial.type === "periodic" ? initial.weekdays : [...ALL_WEEKDAYS],
  );
  const [every, setEvery] = useState(initial.type === "interval" ? initial.every : MIN_INTERVAL);
  const [start, setStart] = useState<DayKey>(
    initial.type === "interval" ? initial.start : initial.type === "periodic" ? (initial.start ?? "") : today,
  );
  const [date, setDate] = useState<DayKey>(initial.type === "scheduled" ? initial.date : addDays(today, 1));
  const [time, setTime] = useState(initial.type === "normal" ? "" : (initial.time ?? ""));
  const withTime = time ? { time } : {};

  const schedule: Schedule =
    kind === "scheduled"
      ? { type: "scheduled", date, ...withTime }
      : kind === "periodic"
        ? mode === "interval"
          ? { type: "interval", every, start: start || today, ...withTime }
          : { type: "periodic", weekdays, ...(start ? { start } : {}), ...withTime }
        : { type: "normal" };

  const issue = pastIssue(schedule, saved ?? null, today, now);
  const savedDay = saved && firstDayOf(saved);
  const minDay = savedDay !== undefined && savedDay < today ? undefined : today;

  return { schedule, kind, mode, time, issue, minDay, setKind, setMode, setWeekdays, setEvery, setStart, setDate, setTime };
}

export type ScheduleDraft = ReturnType<typeof useScheduleDraft>;

export function ScheduleFields({ draft }: { draft: ScheduleDraft }) {
  return (
    <>
      <ScheduleInputs draft={draft} />
      <PastNotice draft={draft} />
    </>
  );
}

function PastNotice({ draft }: { draft: ScheduleDraft }) {
  const f = useT().scheduleForm;
  if (!draft.issue) return null;
  return (
    <p role="alert" className={`${ALERT} mt-2`}>
      {draft.issue === "date" ? f.pastDate : f.pastTime}
    </p>
  );
}

function ScheduleInputs({ draft }: { draft: ScheduleDraft }) {
  const { schedule } = draft;
  const locale = useLocale();
  const f = useT().scheduleForm;
  const names = weekdayNames(locale, "long");

  if (draft.kind === "periodic") {
    return (
      <div className="flex flex-col gap-2">
        <div role="radiogroup" aria-label={f.repeat} className="flex gap-1 text-[13px]">
          {(
            [
              ["weekdays", f.weekdays],
              ["interval", f.interval],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={draft.mode === value}
              onClick={() => draft.setMode(value)}
              className={`h-8 rounded-lg px-2.5 font-medium transition ${
                draft.mode === value ? "bg-stone-200/70 text-stone-900" : "text-stone-500 hover:text-stone-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {schedule.type === "periodic" && (
          <>
            <div role="group" aria-label={f.weekdays} className="flex gap-1.5">
              {weekdayNames(locale, "narrow").map((initial, i) => {
                const day = i as Weekday;
                const selected = schedule.weekdays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={selected}
                    aria-label={names[day]}
                    onClick={() => draft.setWeekdays(toggleWeekday(schedule.weekdays, day))}
                    className={`flex size-9 items-center justify-center rounded-full text-[13px] font-semibold ring-1 transition ${
                      selected
                        ? "bg-red-50 text-red-600 ring-red-200"
                        : "bg-white text-stone-400 ring-stone-200 hover:text-stone-700"
                    }`}
                  >
                    {initial}
                  </button>
                );
              })}
            </div>
            <StartField draft={draft} value={schedule.start ?? ""} optional />
          </>
        )}

        {schedule.type === "interval" && (
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-stone-500">
            <label className="flex items-center gap-2">
              {f.everyBefore}
              <input
                type="number"
                inputMode="numeric"
                min={MIN_INTERVAL}
                max={MAX_INTERVAL}
                required
                value={Number.isNaN(schedule.every) ? "" : schedule.every}
                onChange={(e) => draft.setEvery(e.target.valueAsNumber)}
                className={`${SMALL_INPUT} w-16 text-center tabular-nums`}
              />
              {f.everyAfter}
            </label>
            <StartField draft={draft} value={schedule.start} />
          </div>
        )}
        <TimeField draft={draft} />
      </div>
    );
  }

  if (schedule.type === "scheduled") {
    return (
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 text-[13px] text-stone-500">
          {f.startsOn}
          <input
            type="date"
            required
            min={draft.minDay}
            value={schedule.date}
            onChange={(e) => draft.setDate(e.target.value)}
            className={SMALL_INPUT}
          />
        </label>
        <TimeField draft={draft} />
      </div>
    );
  }

  return null;
}

function StartField({ draft, value, optional = false }: { draft: ScheduleDraft; value: DayKey; optional?: boolean }) {
  const f = useT().scheduleForm;
  return (
    <div className="flex items-center gap-2 text-[13px] text-stone-500">
      <label className="flex items-center gap-2">
        {optional ? f.startsOn : f.startsOnInline}
        <input
          type="date"
          required={!optional}
          min={draft.minDay}
          value={value}
          onChange={(e) => draft.setStart(e.target.value)}
          className={SMALL_INPUT}
        />
      </label>
      {optional &&
        (value ? (
          <button
            type="button"
            onClick={() => draft.setStart("")}
            className="h-8 rounded-lg px-2 font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-800"
          >
            {f.noDate}
          </button>
        ) : (
          <span className="text-stone-400">{f.always}</span>
        ))}
    </div>
  );
}

function TimeField({ draft }: { draft: ScheduleDraft }) {
  const f = useT().scheduleForm;
  return (
    <div className="flex items-center gap-2 text-[13px] text-stone-500">
      <label className="flex items-center gap-2">
        {f.remindAt}
        <input
          type="time"
          value={draft.time}
          onChange={(e) => draft.setTime(e.target.value)}
          aria-label={f.remindLabel}
          className={SMALL_INPUT}
        />
      </label>
      {draft.time ? (
        <button
          type="button"
          onClick={() => draft.setTime("")}
          className="h-8 rounded-lg px-2 font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-800"
        >
          {f.noTime}
        </button>
      ) : (
        <span className="text-stone-400">{f.optional}</span>
      )}
    </div>
  );
}

export function PriorityToggle({
  value,
  onChange,
  withLabel = false,
  className = "",
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  withLabel?: boolean;
  className?: string;
}) {
  const t = useT();
  return (
    <button
      type="button"
      aria-pressed={value}
      aria-label={withLabel ? undefined : t.common.priority}
      title={t.scheduleForm.priorityHint}
      onClick={() => onChange(!value)}
      className={`flex shrink-0 items-center justify-center gap-1.5 rounded-xl text-[13px] font-semibold transition ${
        value ? "bg-red-50 text-red-600" : "text-stone-400 hover:bg-stone-100 hover:text-stone-700"
      } ${className}`}
    >
      <FlagIcon className="size-4" />
      {withLabel && t.common.priority}
    </button>
  );
}
