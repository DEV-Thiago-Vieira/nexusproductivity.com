import Link from "next/link";
import type { ReactNode } from "react";
import { getDictionary } from "@/i18n/dictionaries/index.ts";
import type { Locale } from "@/i18n/locales.ts";
import { localizedPath } from "@/i18n/routing.ts";
import { DONATION_URL } from "@/shared/lib/site.ts";
import { CheckIcon, HeartIcon } from "@/shared/ui/icons";
import { PageHeader } from "@/shared/ui/page-header";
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

function Donate({ cta, note, unavailable }: { cta: string; note: string; unavailable: string }) {
  if (!DONATION_URL) return <p className="rounded-xl bg-stone-100 px-4 py-3 text-[13px] text-stone-500">{unavailable}</p>;
  return (
    <div className="flex flex-col gap-2">
      <a
        href={DONATION_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-12 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 text-[15px] font-semibold text-white transition hover:bg-red-600 active:scale-[0.98]"
      >
        <HeartIcon className="size-4.5" />
        {cta}
      </a>
      <p className="text-center text-[12px] leading-snug text-stone-400">{note}</p>
    </div>
  );
}

export function SupportPage({ locale }: { locale: Locale }) {
  const { support: t, common } = getDictionary(locale);
  const home = localizedPath("home", locale);

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title={t.title} backHref={home} backLabel={common.back} />

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+2rem)]">
        <section className={`${SURFACE} flex flex-col gap-5 p-5`}>
          <div className="flex items-start gap-4">
            <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <HeartIcon className="size-5.5" />
            </span>
            <p className="text-[17px] leading-snug font-bold tracking-tight text-stone-900">{t.lead}</p>
          </div>
          <Donate cta={t.cta} note={t.ctaNote} unavailable={t.unavailable} />
        </section>

        <section className={`${SURFACE} flex flex-col gap-6 p-5`}>
          <p className="text-[15px] leading-relaxed text-stone-600">{t.story}</p>
          <List title={t.fundsTitle} items={t.funds} icon={<HeartIcon className="size-4" />} />
          <List title={t.promiseTitle} items={t.promises} icon={<CheckIcon className="size-4" />} />
        </section>

        <section className={`${SURFACE} flex flex-col gap-1.5 p-5`}>
          <h2 className="text-[13px] font-bold tracking-wide text-stone-400 uppercase">{t.otherTitle}</h2>
          <p className="text-[15px] leading-relaxed text-stone-600">{t.other}</p>
          <p className="mt-3 text-center text-[15px] font-semibold text-stone-700">{t.thanks}</p>
        </section>

        <Link
          href={home}
          className="flex h-11 items-center justify-center rounded-xl bg-white px-4 text-sm font-semibold text-stone-700 ring-1 ring-stone-200 transition hover:bg-stone-50"
        >
          {t.backToApp}
        </Link>
      </main>
    </div>
  );
}
