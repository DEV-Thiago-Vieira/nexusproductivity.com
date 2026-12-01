import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { formatDay, type DayKey } from "@/shared/lib/dates.ts";
import { getDictionary } from "@/i18n/dictionaries/index.ts";
import type { Locale } from "@/i18n/locales.ts";
import { localizedPath, type RouteKey } from "@/i18n/routing.ts";
import { SURFACE } from "@/shared/ui/ui";
import { PAGE_MAIN, PageHeader } from "@/shared/ui/page-header";

export type Inline = string | { route: RouteKey; text: string };

export type Paragraph = string | Inline[];

export type LegalBlock = { title: string; body: (Paragraph | { list: Paragraph[] })[] };

export type LegalDoc = {
  title: string;
  intro: Paragraph;
  blocks: LegalBlock[];
  contact: { title: string; lead: string; fallback: string };
};

const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null;

const LINK = "font-semibold text-stone-800 underline underline-offset-4";

function Text({ value, locale }: { value: Paragraph; locale: Locale }) {
  if (typeof value === "string") return value;
  return value.map((part, i) =>
    typeof part === "string" ? (
      <Fragment key={i}>{part}</Fragment>
    ) : (
      <Link key={i} href={localizedPath(part.route, locale)} className={LINK}>
        {part.text}
      </Link>
    ),
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-[17px] font-bold tracking-tight text-stone-900">{title}</h2>
      <div className="flex flex-col gap-2 text-[15px] leading-relaxed text-stone-600">{children}</div>
    </section>
  );
}

function Contact({ lead, fallback }: LegalDoc["contact"]) {
  if (!CONTACT) return <p>{fallback}</p>;
  return (
    <p>
      {lead}{" "}
      <a href={`mailto:${CONTACT}`} className={LINK}>
        {CONTACT}
      </a>
      .
    </p>
  );
}

export function LegalPage({
  doc,
  locale,
  updated,
  related,
}: {
  doc: LegalDoc;
  locale: Locale;
  updated: DayKey;
  related: { route: RouteKey; text: string };
}) {
  const t = getDictionary(locale).common;
  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title={doc.title} backHref={localizedPath("home", locale)} backLabel={t.back} />
      <main className={PAGE_MAIN}>

        <article className={`${SURFACE} flex flex-col gap-6 p-5`}>
          <p className="text-[15px] leading-relaxed text-stone-600">
            <Text value={doc.intro} locale={locale} />
          </p>

          {doc.blocks.map((block) => (
            <Block key={block.title} title={block.title}>
              {block.body.map((item, i) =>
                typeof item === "object" && "list" in item ? (
                  <ul key={i} className="list-disc pl-5">
                    {item.list.map((entry, j) => (
                      <li key={j}>
                        <Text value={entry} locale={locale} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p key={i}>
                    <Text value={item} locale={locale} />
                  </p>
                ),
              )}
            </Block>
          ))}

          <Block title={doc.contact.title}>
            <Contact {...doc.contact} />
          </Block>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-stone-400">
            <p>{t.lastUpdated(formatDay(updated, locale, { day: "numeric", month: "long", year: "numeric" }))}</p>
            <Link href={localizedPath(related.route, locale)} className="underline-offset-4 hover:text-stone-600 hover:underline">
              {related.text}
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
