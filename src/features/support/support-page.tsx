import Link from "next/link";
import type { ReactNode } from "react";
import { getDictionary } from "@/i18n/dictionaries/index.ts";
import type { Locale } from "@/i18n/locales.ts";
import { localizedPath } from "@/i18n/routing.ts";
import { DONATION_URL } from "@/shared/lib/site.ts";
import { CheckIcon, HeartIcon } from "@/shared/ui/icons";
import { SURFACE } from "@/shared/ui/ui";

function List({ title, items, icon }: { title: string; items: string[]; icon: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[13px] font-bold tracking-wide text-stone-400 uppercase">{title}</h2>
      <ul className="flex flex-col gap-2.5">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-stone-700">
            <span aria-hidden className="mt-1 shrink-0 text-red-500">
              {icon}
            </span>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SupportPage({ locale }: { locale: Locale }) {
  const { support: t, common } = getDictionary(locale);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)]">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">{t.title}</h1>
        <Link href={localizedPath("home", locale)} className="shrink-0 rounded-xl px-3 py-2 text-sm font-medium text-stone-500 hover:bg-stone-200/50 hover:text-stone-800">
          {common.back}
        </Link>
      </div>

      <article className={`${SURFACE} flex flex-col gap-6 p-5`}>
        <div className="flex items-start gap-4">
          <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <HeartIcon className="size-6" />
          </span>
          <div className="flex flex-col gap-2">
            <p className="text-[17px] leading-snug font-bold tracking-tight text-stone-900">{t.lead}</p>
            <p className="text-[15px] leading-relaxed text-stone-600">{t.story}</p>
          </div>
        </div>

        <List title={t.fundsTitle} items={t.funds} icon={<HeartIcon className="size-4" />} />
        <List title={t.promiseTitle} items={t.promises} icon={<CheckIcon className="size-4" />} />

        <div className="flex flex-col gap-2">
          {DONATION_URL ? (
            <a
              href={DONATION_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 text-[15px] font-semibold text-white transition hover:bg-red-600 active:scale-[0.98]"
            >
              <HeartIcon className="size-4.5" />
              {t.cta}
            </a>
          ) : (
            <p className="rounded-xl bg-stone-100 px-4 py-3 text-[13px] text-stone-500">{t.unavailable}</p>
          )}
          {DONATION_URL && <p className="text-center text-[12px] leading-snug text-stone-400">{t.ctaNote}</p>}
        </div>

        <section className="flex flex-col gap-1.5 border-t border-stone-100 pt-5">
          <h2 className="text-[13px] font-bold tracking-wide text-stone-400 uppercase">{t.otherTitle}</h2>
          <p className="text-[15px] leading-relaxed text-stone-600">{t.other}</p>
        </section>

        <p className="text-center text-[15px] font-semibold text-stone-700">{t.thanks}</p>
      </article>
    </main>
  );
}
