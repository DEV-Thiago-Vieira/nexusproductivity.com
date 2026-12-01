import type { ComponentType, SVGProps } from "react";
import { useT } from "@/i18n/provider";
import { CalendarIcon, ChartIcon, ListIcon, TargetIcon } from "./icons";

export type Tab = "today" | "tasks" | "goals" | "progress";

const TABS: { value: Tab; Icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { value: "today", Icon: CalendarIcon },
  { value: "tasks", Icon: ListIcon },
  { value: "goals", Icon: TargetIcon },
  { value: "progress", Icon: ChartIcon },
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
  const t = useT();
  return (
    <nav
      aria-label={t.nav.label}
      className={`mx-auto w-full max-w-xl px-2 ${hideOnTouch ? "pointer-coarse:hidden" : ""}`}
    >
      <ul className="flex">
        {TABS.map(({ value: tab, Icon }) => {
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
                {t.nav[tab]}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
