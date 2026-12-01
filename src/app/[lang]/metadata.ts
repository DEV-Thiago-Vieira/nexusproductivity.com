import type { Metadata } from "next";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries/index.ts";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/locales.ts";
import { alternateLanguages, localizedPath, type RouteKey } from "@/i18n/routing.ts";
import { pageSeo } from "@/i18n/seo.ts";

type PageMeta = { title: string; description?: string };

export async function localeMetadata(
  params: Promise<{ lang: string }>,
  route: RouteKey,
  pick: (meta: Dictionary["meta"]) => PageMeta,
): Promise<Metadata> {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const meta = getDictionary(locale).meta;
  const { title, description = meta.description } = pick(meta);
  return {
    title,
    description,
    alternates: { canonical: localizedPath(route, locale), languages: alternateLanguages(route) },
    ...pageSeo(route, locale, { title, description, imageAlt: meta.imageAlt }),
  };
}
