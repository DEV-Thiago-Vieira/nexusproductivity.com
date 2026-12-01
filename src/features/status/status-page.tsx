"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Health, HealthStatus } from "@/server/api/health.ts";
import { HTML_LANG } from "@/i18n/locales.ts";
import { useLocale, useLocalePath, useT } from "@/i18n/provider";
import { SURFACE } from "@/shared/ui/ui";

const REFRESH_MS = 30_000;

type Overall = HealthStatus | "checking" | "unreachable";

const TONE: Record<Overall, { dot: string; banner: string }> = {
  ok: { dot: "bg-emerald-500", banner: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  degraded: { dot: "bg-amber-500", banner: "bg-amber-50 text-amber-800 ring-amber-200" },
  down: { dot: "bg-red-500", banner: "bg-red-50 text-red-700 ring-red-200" },
  unreachable: { dot: "bg-red-500", banner: "bg-red-50 text-red-700 ring-red-200" },
  checking: { dot: "bg-stone-300 motion-safe:animate-pulse", banner: "bg-stone-100 text-stone-600 ring-stone-200" },
};

const subscribeOnline = (notify: () => void) => {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
};

function useOnline() {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
}

async function fetchHealth(): Promise<Health | null> {
  try {
    const res = await fetch("/api/health", { cache: "no-store" });
    return (await res.json()) as Health;
  } catch {
    return null;
  }
}

function Row({ label, ok, value }: { label: string; ok: boolean | null; value: string }) {
  const dot = ok === null ? "bg-stone-300" : ok ? "bg-emerald-500" : "bg-red-500";
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span className="text-[15px] text-stone-700">{label}</span>
      <span className="flex items-center gap-2 text-[13px] font-semibold text-stone-600 tabular-nums">
        <span aria-hidden className={`size-2 rounded-full ${dot}`} />
        {value}
      </span>
    </div>
  );
}

export function StatusPage() {
  const t = useT().status;
  const { common } = useT();
  const locale = useLocale();
  const path = useLocalePath();
  const online = useOnline();
  const [health, setHealth] = useState<Health | null>(null);
  const [overall, setOverall] = useState<Overall>("checking");

  const check = useCallback(async () => {
    setOverall("checking");
    const result = await fetchHealth();
    setHealth(result);
    setOverall(result?.status ?? "unreachable");
  }, []);

  useEffect(() => {
    const first = window.setTimeout(check, 0);
    const timer = window.setInterval(check, REFRESH_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [check]);

  const db = health?.checks.database;
  const auth = health?.checks.auth;
  const reached = health !== null;
  const state = (ok: boolean | undefined) => (ok === undefined ? null : ok);
  const checkedAt = health
    ? new Intl.DateTimeFormat(HTML_LANG[locale], { dateStyle: "short", timeStyle: "medium" }).format(new Date(health.checkedAt))
    : "–";

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)]">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">{t.title}</h1>
        <Link href={path("home")} className="shrink-0 rounded-xl px-3 py-2 text-sm font-medium text-stone-500 hover:bg-stone-200/50 hover:text-stone-800">
          {common.back}
        </Link>
      </div>

      <p className="-mt-3 text-[13px] leading-relaxed text-stone-500">{t.intro}</p>

      <p role="status" aria-live="polite" className={`flex items-center gap-3 rounded-[1.25rem] px-5 py-4 text-[15px] font-bold ring-1 ${TONE[overall].banner}`}>
        <span aria-hidden className={`size-3 shrink-0 rounded-full ${TONE[overall].dot}`} />
        {t[overall]}
      </p>

      {!online && <p className="-mt-2 rounded-xl bg-amber-50 px-4 py-3 text-[13px] leading-snug text-amber-800">{t.offlineNote}</p>}

      <section className={`${SURFACE} divide-y divide-stone-100 px-5 py-1`}>
        <Row label={t.server} ok={overall === "checking" && !health ? null : reached} value={reached ? t.operational : overall === "checking" ? t.checking : t.unavailable} />
        <Row
          label={t.database}
          ok={state(db?.ok)}
          value={db ? (db.ok ? `${t.operational} · ${db.latencyMs} ${t.latency}` : t.unavailable) : "–"}
        />
        <Row label={t.auth} ok={state(auth?.ok)} value={auth ? (auth.ok ? t.configured : t.notConfigured) : "–"} />
        <Row label={t.google} ok={state(auth?.google)} value={auth ? (auth.google ? t.configured : t.notConfigured) : "–"} />
        <Row label={t.version} ok={null} value={health?.version ?? "–"} />
        <Row label={t.checkedAt} ok={null} value={checkedAt} />
      </section>

      <button
        type="button"
        onClick={check}
        disabled={overall === "checking"}
        className="flex h-11 items-center justify-center rounded-xl bg-stone-900 px-4 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:opacity-60"
      >
        {overall === "checking" ? t.checking : t.refresh}
      </button>
    </main>
  );
}
