import type { ComponentType, SVGProps } from "react";
import { CalendarIcon, ChartIcon, ListIcon, TargetIcon } from "./icons";

export type Tab = "today" | "tasks" | "goals" | "progress";

const TABS: { value: Tab; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { value: "today", label: "Hoje", Icon: CalendarIcon },
  { value: "tasks", label: "Tarefas", Icon: ListIcon },
  { value: "goals", label: "Objetivos", Icon: TargetIcon },
  { value: "progress", label: "Progresso", Icon: ChartIcon },
];

export function BottomNav({
  value,
  onChange,
  hideOnTouch = false,
}: {
  value: Tab;
  onChange: (tab: Tab) => void;
  hideOnTouch?: boolean;
}) {
  return (
    <nav
      aria-label="Seções"
      className={`mx-auto w-full max-w-xl px-2 ${hideOnTouch ? "[@media(pointer:coarse)]:hidden" : ""}`}
    >
      <ul className="flex">
        {TABS.map(({ value: tab, label, Icon }) => {
          const active = value === tab;
          return (
            <li key={tab} className="flex-1">
              <button
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onChange(tab)}
                className={`flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-xl text-[11px] transition ${
                  active ? "font-semibold text-stone-900" : "font-medium text-stone-400 hover:text-stone-700"
                }`}
              >
                <Icon className={`size-5 ${active ? "text-red-600" : ""}`} />
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
