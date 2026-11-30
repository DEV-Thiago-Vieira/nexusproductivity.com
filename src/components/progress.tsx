"use client";

import type { ProgressView } from "@/lib/streak.ts";
import { FlameIcon } from "./icons";

const days = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`;

export function Progress({
  view,
  dateLabel,
  onOpen,
}: {
  view: ProgressView | null;
  dateLabel?: string;
  onOpen?: () => void;
}) {
  const label = view?.stage === "cycle" ? "Ciclo de 7 dias" : "Primeiros 3 dias";
  const goal = view?.goal ?? 3;
  const active = (view?.streakDays ?? 0) > 0;

  return (
    <header className="sticky top-0 z-20 border-b border-stone-200/60 bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-lg">
      <button
        type="button"
        disabled={!view}
        onClick={onOpen}
        className="mx-auto block w-full max-w-xl px-5 pt-4 pb-3.5 text-left"
      >
        <span className="flex items-center justify-between gap-3">
          <span className="min-w-0">
            <span className="block text-lg leading-tight font-bold tracking-tight text-stone-900">Nexus</span>
            <span className="block truncate text-[13px] text-stone-500 first-letter:uppercase">{dateLabel ?? " "}</span>
          </span>
          <span
            className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-bold tabular-nums transition-colors ${
              active ? "bg-red-50 text-red-600" : "bg-stone-100 text-stone-400"
            }`}
          >
            <FlameIcon className="size-4" />
            {view ? days(view.streakDays) : "–"}
          </span>
        </span>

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
          <span className="shrink-0 text-[13px] text-stone-500">
            <span className="font-bold text-stone-900 tabular-nums">{view ? `${view.current}/${view.goal}` : "–"}</span>{" "}
            · {label}
          </span>
        </span>
        <span className="sr-only">Ver progresso</span>
      </button>
    </header>
  );
}
