import type { ReactNode, Ref } from "react";
import type { ProgressView } from "@/features/progress/streak.ts";
import { useT } from "@/i18n/provider";
import { FlameIcon } from "@/shared/ui/icons";

export function Progress({
  view,
  title,
  dateLabel,
  actions,
  ref,
}: {
  view: ProgressView | null;
  title: string;
  dateLabel?: string;
  actions?: ReactNode;
  ref?: Ref<HTMLElement>;
}) {
  const t = useT();
  const label = view?.stage === "cycle" ? t.header.cycle : t.header.firstDays;
  const goal = view?.goal ?? 3;
  const active = (view?.streakDays ?? 0) > 0;

  return (
    <header ref={ref} className="sticky top-0 z-20 border-b border-stone-200/60 bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-lg">
      <div className="mx-auto w-full max-w-xl px-5 pt-4 pb-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-lg leading-tight font-bold tracking-tight text-stone-900">{title}</p>
            <p className="truncate text-[13px] text-stone-500 first-letter:uppercase">{dateLabel ?? " "}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <span
              className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-bold whitespace-nowrap tabular-nums transition-colors ${
                active ? "bg-red-50 text-red-600" : "bg-stone-100 text-stone-400"
              }`}
            >
              <FlameIcon className="size-4 shrink-0" />
              {view ? t.common.days(view.streakDays) : "–"}
            </span>
            {actions}
          </div>
        </div>

        <span className="mt-3.5 flex items-center gap-3">
          <span className="flex flex-1 gap-1.5" aria-hidden>
            {Array.from({ length: goal }, (_, i) => (
              <span
                key={i}
                className={`h-2 flex-1 rounded-full transition-colors duration-500 ${
                  view && i < view.current ? "bg-red-500" : "bg-stone-200"
                }`}
              />
            ))}
          </span>
          <span className="shrink-0 text-[13px] whitespace-nowrap text-stone-500">
            <span className="font-bold text-stone-900 tabular-nums">{view ? `${view.current}/${view.goal}` : "–"}</span>{" "}
            · {label}
          </span>
        </span>
      </div>
    </header>
  );
}
