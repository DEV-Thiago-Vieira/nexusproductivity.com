"use client";

import Link from "next/link";
import { useLocalePath, useT } from "@/i18n/provider";
import { EmptyIllustration } from "@/shared/ui/illustrations";

export default function NotFound() {
  const t = useT();
  const path = useLocalePath();
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <title>{t.meta.notFound}</title>
      <EmptyIllustration className="w-44" />
      <h1 className="text-xl font-bold tracking-tight text-stone-900">{t.notFound.title}</h1>
      <p className="max-w-72 text-sm leading-relaxed text-stone-500">{t.notFound.body}</p>
      <Link
        href={path("home")}
        className="mt-2 flex h-11 items-center rounded-xl bg-stone-900 px-5 text-sm font-semibold text-white transition hover:bg-stone-700"
      >
        {t.notFound.home}
      </Link>
    </main>
  );
}
