"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { describeDay, heatmapMove, monthLabels, type HeatCell, type HeatLevel, type ProgressTotals } from "@/lib/progress.ts";
import { SURFACE } from "./ui";

const days = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`;
const cycles = (n: number) => `${n} ${n === 1 ? "ciclo" : "ciclos"}`;

const LEVELS: Record<HeatLevel, string> = {
  0: "bg-stone-200/70",
  1: "bg-emerald-500/30",
  2: "bg-emerald-500/55",
  3: "bg-emerald-500/80",
  4: "bg-emerald-500",
};

const NAV_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"]);

const STREAK_RING = "ring-2 ring-inset ring-red-500";

export function ProgressPanel({ totals, grid }: { totals: ProgressTotals; grid: (HeatCell | null)[][] }) {
  return (
    <>
      <Totals totals={totals} />
      <Heatmap grid={grid} />
    </>
  );
}

function Totals({ totals }: { totals: ProgressTotals }) {
  const record = totals.streakDays === totals.bestDays;
  return (
    <section aria-label="Totais" className="grid grid-cols-2 gap-2.5">
      <Stat
        label="Sequência atual"
        badge={record && totals.streakDays > 0 ? "Seu recorde" : undefined}
        value={days(totals.streakDays)}
        detail={cycles(totals.streakCycles)}
        accent
        wide={record}
      />
      {!record && <Stat label="Melhor sequência" value={days(totals.bestDays)} detail={cycles(totals.bestCycles)} />}
      <Stat label="Ciclos completos" value={String(totals.totalCycles)} detail="de 7 dias seguidos" />
      <Stat label="Dias concluídos" value={String(totals.completedDays)} detail="meta do dia cumprida" />
      <Stat
        label="Objetivos concluídos"
        value={String(totals.goalsDone)}
        detail={totals.goalsDone === 1 ? "objetivo" : "objetivos"}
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
  const scroller = useRef<HTMLDivElement>(null);
  const cells = grid.flat().filter((c): c is HeatCell => c !== null);
  const [selected, setSelected] = useState(() => cells[cells.length - 1]?.day);
  const current = cells.find((c) => c.day === selected) ?? cells[cells.length - 1];
  const cellsRef = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState<string | undefined>(undefined);
  const focus = cells.find((c) => c.day === focused)?.day ?? current.day;
  const columns: CSSProperties = { gridTemplateColumns: `repeat(${grid.length}, 0.75rem)` };

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="flex min-h-9 items-center px-1.5 text-[15px] font-bold tracking-tight text-stone-800">
        Último ano
      </h2>
      <div className={`${SURFACE} p-4`}>
        <div ref={scroller} className="-mx-1 overflow-x-auto px-1 pb-1">
          <div className="w-max">
            <div className="grid gap-[3px] text-[11px] text-stone-400" style={columns} aria-hidden>
              {monthLabels(grid).map((m) => (
                <span key={m.week} className="whitespace-nowrap" style={{ gridColumnStart: m.week + 1 }}>
                  {m.label}
                </span>
              ))}
            </div>
            <div
              ref={cellsRef}
              role="group"
              aria-label="Mapa de calor das tarefas concluídas por dia no último ano. Use as setas para navegar."
              className="mt-1 grid grid-flow-col grid-rows-7 gap-[3px]"
              style={columns}
              onKeyDown={(e) => {
                if (!NAV_KEYS.has(e.key)) return;
                e.preventDefault();
                const next = heatmapMove(grid, focus, e.key);
                setFocused(next);
                cellsRef.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus();
              }}
            >
              {grid.flat().map((c, i) =>
                c ? (
                  <button
                    key={c.day}
                    type="button"
                    data-day={c.day}
                    tabIndex={c.day === focus ? 0 : -1}
                    aria-label={describeDay(c)}
                    aria-pressed={c.day === current.day}
                    title={describeDay(c)}
                    onClick={() => {
                      setSelected(c.day);
                      setFocused(c.day);
                    }}
                    className={`size-3 cursor-pointer rounded-[3px] ${LEVELS[c.level]} ${c.streak ? STREAK_RING : ""} ${
                      c.day === current.day ? "outline-2 outline-offset-1 outline-stone-900" : ""
                    } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500`}
                  />
                ) : (
                  <span key={`empty-${i}`} className="size-3" />
                ),
              )}
            </div>
          </div>
        </div>
        {current && (
          <p aria-live="polite" className="mt-3 text-[13px] text-stone-600 first-letter:uppercase">
            {describeDay(current)}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[11px] text-stone-400">
          <span className="flex items-center gap-1">
            Menos
            {([0, 1, 2, 3, 4] as const).map((l) => (
              <span key={l} className={`size-3 rounded-[3px] ${LEVELS[l]}`} />
            ))}
            Mais
          </span>
          <span className="flex items-center gap-1.5">
            <span className={`size-3 rounded-[3px] ${LEVELS[2]} ${STREAK_RING}`} />
            Contou para a sequência
          </span>
        </div>
      </div>
    </section>
  );
}
