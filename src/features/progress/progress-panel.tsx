import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { describeDay, heatShade, heatmapMove, monthLabels, type HeatCell, type HeatLevel, type ProgressTotals } from "@/features/progress/progress.ts";
import { useLocale, useT } from "@/i18n/provider";
import { SupportNudge } from "@/features/support/support-links";
import { SURFACE } from "@/shared/ui/ui";

const LEVELS: Record<HeatLevel, string> = {
  0: "bg-stone-200/70",
  1: "bg-emerald-500/30",
  2: "bg-emerald-500/55",
  3: "bg-emerald-500/80",
  4: "bg-emerald-500",
};

const NAV_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"]);

const STREAK_LEVELS: Record<Exclude<HeatLevel, 0>, string> = {
  1: "bg-red-500/30",
  2: "bg-red-500/55",
  3: "bg-red-500/80",
  4: "bg-red-500",
};

function cellColor(cell: HeatCell): string {
  const shade = heatShade(cell);
  if (!shade) return LEVELS[0];
  return shade.tone === "streak" ? STREAK_LEVELS[shade.level] : LEVELS[shade.level];
}

export function ProgressPanel({ totals, grid }: { totals: ProgressTotals; grid: (HeatCell | null)[][] }) {
  return (
    <>
      <Totals totals={totals} />
      <Heatmap grid={grid} />
      <SupportNudge />
    </>
  );
}

function Totals({ totals }: { totals: ProgressTotals }) {
  const record = totals.streakDays === totals.bestDays;
  const t = useT();
  const { days } = t.common;
  const { cycles } = t.progress;
  return (
    <section aria-label={t.progress.totals} className="grid grid-cols-2 gap-2.5">
      <Stat
        label={t.progress.currentStreak}
        badge={record && totals.streakDays > 0 ? t.progress.record : undefined}
        value={days(totals.streakDays)}
        detail={cycles(totals.streakCycles)}
        accent
        wide={record}
      />
      {!record && <Stat label={t.progress.bestStreak} value={days(totals.bestDays)} detail={cycles(totals.bestCycles)} />}
      <Stat label={t.progress.fullCycles} value={String(totals.totalCycles)} detail={t.progress.fullCyclesDetail} />
      <Stat label={t.progress.completedDays} value={String(totals.completedDays)} detail={t.progress.completedDaysDetail} />
      <Stat
        label={t.progress.goalsDone}
        value={String(totals.goalsDone)}
        detail={t.progress.goalsUnit(totals.goalsDone)}
        wide
      />
    </section>
  );
}

type StatProps = { label: string; value: string; detail?: string; badge?: string; accent?: boolean; wide?: boolean };

function Stat({ label, value, detail, badge, accent, wide }: StatProps) {
  return (
    <div
      className={`rounded-2xl p-3.5 ${wide ? "col-span-2" : ""} ${
        accent ? "bg-red-50 ring-1 ring-red-100" : "bg-white ring-1 ring-stone-200/70"
      }`}
    >
      <p className={`flex items-center justify-between gap-2 text-xs font-medium ${accent ? "text-red-600" : "text-stone-500"}`}>
        {label}
        {badge && <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">{badge}</span>}
      </p>
      <p className={`mt-1 text-xl font-bold tracking-tight tabular-nums ${accent ? "text-red-600" : "text-stone-900"}`}>
        {value}
      </p>
      {detail && <p className={`mt-0.5 text-xs ${accent ? "text-red-500/80" : "text-stone-400"}`}>{detail}</p>}
    </div>
  );
}

function Heatmap({ grid }: { grid: (HeatCell | null)[][] }) {
  const locale = useLocale();
  const t = useT();
  const scroller = useRef<HTMLDivElement>(null);
  const cells = grid.flat().filter((c): c is HeatCell => c !== null);
  const [selected, setSelected] = useState(() => cells[cells.length - 1]?.day);
  const today = cells[cells.length - 1].day;
  const current = cells.find((c) => c.day === selected) ?? cells[cells.length - 1];
  const cellsRef = useRef<HTMLDivElement>(null);
  const columns: CSSProperties = { gridTemplateColumns: `repeat(${grid.length}, 0.75rem)` };

  const [firstVisible, setFirstVisible] = useState(0);
  const weeks = grid.length;

  useLayoutEffect(() => {
    const el = scroller.current;
    const days = cellsRef.current;
    if (!el || !days) return;
    const update = () => {
      const pitch = (days.offsetWidth + 3) / weeks;
      const hidden = el.getBoundingClientRect().left - days.getBoundingClientRect().left;
      setFirstVisible(Math.max(0, Math.ceil(hidden / pitch - 0.01)));
    };
    el.scrollLeft = el.scrollWidth;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, [weeks]);

  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="flex min-h-9 items-center px-1.5 text-[15px] font-bold tracking-tight text-stone-800">
        {t.progress.lastYear}
      </h2>
      <div className={`${SURFACE} p-4`}>
        <div ref={scroller} className="-mx-1 overflow-x-auto px-1 pb-1">
          <div className="w-max">
            <div className="grid gap-[3px] text-[11px] text-stone-400" style={columns} aria-hidden>
              {monthLabels(grid, locale, firstVisible).map((m) => (
                <span key={m.week} className="whitespace-nowrap" style={{ gridColumnStart: m.week + 1 }}>
                  {m.label}
                </span>
              ))}
            </div>
            <div
              ref={cellsRef}
              role="listbox"
              aria-label={t.progress.heatmapLabel}
              aria-orientation="vertical"
              className="mt-1 grid grid-flow-col grid-rows-7 gap-[3px]"
              style={columns}
              onKeyDown={(e) => {
                if (!NAV_KEYS.has(e.key)) return;
                e.preventDefault();
                const next = heatmapMove(grid, current.day, e.key);
                setSelected(next);
                cellsRef.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus();
              }}
            >
              {grid.flat().map((c, i) =>
                c ? (
                  <span
                    key={c.day}
                    role="option"
                    data-day={c.day}
                    tabIndex={c.day === current.day ? 0 : -1}
                    aria-label={describeDay(c, locale)}
                    aria-selected={c.day === current.day}
                    aria-current={c.day === today ? "date" : undefined}
                    title={describeDay(c, locale)}
                    onClick={() => setSelected(c.day)}
                    className={`size-3 cursor-pointer rounded-[3px] ${cellColor(c)} ${
                      c.day === current.day ? "outline-2 outline-offset-1 outline-stone-900" : ""
                    } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500`}
                  />
                ) : (
                  <span key={`empty-${i}`} aria-hidden className="size-3" />
                ),
              )}
            </div>
          </div>
        </div>
        {current && (
          <p className="mt-3 text-[13px] text-stone-600 first-letter:uppercase">
            {describeDay(current, locale)}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[11px] text-stone-400">
          <span className="flex items-center gap-1">
            {t.progress.less}
            {([0, 1, 2, 3, 4] as const).map((l) => (
              <span key={l} className={`size-3 rounded-[3px] ${LEVELS[l]}`} />
            ))}
            {t.progress.more}
          </span>
          <span className="flex items-center gap-1.5">
            <span className={`size-3 rounded-[3px] ${STREAK_LEVELS[4]}`} />
            {t.progress.countedLegend}
          </span>
        </div>
      </div>
    </section>
  );
}
