import Link from "next/link";
import { useEffect, useState } from "react";
import type { DayKey } from "@/shared/lib/dates.ts";
import { useLocalePath, useT } from "@/i18n/provider";
import { HeartIcon } from "@/shared/ui/icons";
import { markShown, parsePromptState, pickPrompt, PROMPT_KEY, WELCOME_KEY, type Prompt } from "./prompt.ts";

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function choosePrompt(streakDays: number, today: DayKey): Prompt | null {
  return pickPrompt(parsePromptState(read(PROMPT_KEY)), { justRegistered: read(WELCOME_KEY) === "1", streakDays, today });
}

export function SupportPrompt({ streakDays, today }: { streakDays: number; today: DayKey }) {
  const path = useLocalePath();
  const t = useT().support;
  const { common } = useT();
  const [prompt, setPrompt] = useState(() => choosePrompt(streakDays, today));

  useEffect(() => {
    if (!prompt) return;
    try {
      localStorage.setItem(PROMPT_KEY, JSON.stringify(markShown(parsePromptState(read(PROMPT_KEY)), prompt, today)));
      localStorage.removeItem(WELCOME_KEY);
    } catch {}
  }, [prompt, today]);

  if (!prompt) return null;

  return (
    <section
      aria-label={t.promptLabel}
      className="flex items-start gap-3.5 rounded-[1.25rem] bg-white p-4 ring-1 ring-stone-200/70 motion-safe:animate-rise"
    >
      <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500">
        <HeartIcon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold tracking-tight text-stone-900">
          {prompt.kind === "welcome" ? t.welcomeTitle : t.streakTitle(prompt.days)}
        </p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-stone-500">{prompt.kind === "welcome" ? t.welcomeBody : t.streakBody}</p>
        <div className="mt-3 flex gap-2">
          <Link
            href={path("support")}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-red-500 px-4 text-sm font-semibold text-white transition hover:bg-red-600 active:scale-95"
          >
            <HeartIcon className="size-4" />
            {t.promptCta}
          </Link>
          <button
            type="button"
            onClick={() => setPrompt(null)}
            className="h-10 rounded-xl px-3 text-sm font-medium text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
          >
            {common.notNow}
          </button>
        </div>
      </div>
    </section>
  );
}
