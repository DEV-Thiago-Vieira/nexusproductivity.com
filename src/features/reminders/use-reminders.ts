import { useEffect, useState } from "react";
import { msUntilTime, toTimeKey, type DayKey, type TimeKey } from "@/shared/lib/dates.ts";
import { nextReminderTime, remindersAt } from "@/features/reminders/reminders.ts";
import { EVE_TIME, eveSummary, eveTag, nextEveTime, tomorrowScheduled } from "@/features/reminders/eve.ts";
import { useLocale } from "@/i18n/provider";
import type { Locale } from "@/i18n/locales.ts";
import type { Task } from "@/shared/lib/types.ts";

const canNotify = () => typeof window !== "undefined" && "Notification" in window;

async function show(title: string, body: string, tag: string) {
  if (!canNotify() || Notification.permission !== "granted") return;
  const options = { body, icon: "/icon/192", tag };
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await registration.showNotification(title, options);
    else new Notification(title, options);
  } catch {
    return;
  }
}

function notifyAt(tasks: Task[], today: DayKey, time: TimeKey, locale: Locale) {
  for (const task of remindersAt(tasks, today, time)) void show(task.text, `Nexus · ${time}`, `${task.id}:${time}`);
  if (time !== EVE_TIME) return;
  const summary = eveSummary(tomorrowScheduled(tasks, today), locale);
  if (summary) void show(summary.title, summary.body, eveTag(today));
}

export function useReminders(tasks: Task[], today: DayKey) {
  const locale = useLocale();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const now = toTimeKey(new Date());
    const next = [nextReminderTime(tasks, today, now), nextEveTime(tasks, today, now)]
      .filter((time): time is TimeKey => time !== null)
      .sort()[0];
    if (!next) return;
    const timer = window.setTimeout(() => {
      notifyAt(tasks, today, next, locale);
      setTick((t) => t + 1);
    }, Math.max(0, msUntilTime(next, new Date())));
    return () => window.clearTimeout(timer);
  }, [tasks, today, tick, locale]);
}
