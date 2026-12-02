import type { ReactNode } from "react";
import { getDictionary } from "@/i18n/dictionaries/index.ts";
import type { Locale } from "@/i18n/locales.ts";
import { localizedPath } from "@/i18n/routing.ts";
import { SURFACE } from "@/shared/ui/ui";
import { PAGE_MAIN, PageHeader } from "@/shared/ui/page-header";
import { parseInline, type ChangelogBlock, type Release } from "./changelog.ts";

function Inline({ text }: { text: string }) {
  return parseInline(text).map((part, i): ReactNode => {
    if (part.kind === "bold") return <strong key={i} className="font-semibold text-stone-800">{part.text}</strong>;
    if (part.kind === "italic") return <em key={i}>{part.text}</em>;
    if (part.kind === "code") return <code key={i} className="rounded bg-stone-100 px-1 py-0.5 text-[13px] text-stone-700">{part.text}</code>;
    return part.text;
  });
}

function Block({ block }: { block: ChangelogBlock }) {
  if (block.kind === "heading") return <h3 className="pt-1 text-[13px] font-bold tracking-wide text-stone-400 uppercase">{block.text}</h3>;
  if (block.kind === "paragraph")
    return (
      <p>
        <Inline text={block.text} />
      </p>
    );
  return (
    <ul className="flex list-disc flex-col gap-1.5 pl-5">
      {block.items.map((item, i) => (
        <li key={i}>
          <Inline text={item} />
        </li>
      ))}
    </ul>
  );
}

export function ChangelogPage({ releases, locale }: { releases: Release[]; locale: Locale }) {
  const { changelog: t, common } = getDictionary(locale);
  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title={t.title} backHref={localizedPath("settings", locale)} backLabel={common.back} />
      <main className={PAGE_MAIN}>
        {releases.map((release, i) => (
          <article key={release.version} id={`v${release.version}`} className={`${SURFACE} flex flex-col gap-3 p-5`}>
            <header className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-bold text-red-600">v{release.version}</span>
                {i === 0 && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-600">{t.current}</span>}
              </div>
              <h2 className="text-[17px] font-bold tracking-tight text-stone-900">{release.title}</h2>
            </header>
            <div className="flex flex-col gap-2.5 text-[14px] leading-relaxed text-stone-600">
              {release.blocks.map((block, j) => (
                <Block key={j} block={block} />
              ))}
            </div>
          </article>
        ))}
      </main>
    </div>
  );
}
