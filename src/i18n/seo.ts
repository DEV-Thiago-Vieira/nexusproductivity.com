import type { Metadata, MetadataRoute } from "next";
import { DEFAULT_LOCALE, HTML_LANG, LOCALES, type Locale } from "./locales.ts";
import { localizedPath, type RouteKey } from "./routing.ts";

const INDEXED: readonly RouteKey[] = ["home", "support", "privacy", "terms"];

const OG_LOCALE: Record<Locale, string> = { en: "en_US", pt: "pt_BR", es: "es_ES" };

const OG_SIZE = { width: 1200, height: 630 };

export const isIndexed = (route: RouteKey) => INDEXED.includes(route);

export const ogImagePath = (locale: Locale) => `/og/${locale}`;

type PageText = { title: string; description: string; imageAlt: string };

export function pageSeo(route: RouteKey, locale: Locale, { title, description, imageAlt }: PageText): Metadata {
  const image = ogImagePath(locale);
  return {
    ...(isIndexed(route) ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      type: "website",
      siteName: "Nexus",
      title,
      description,
      url: localizedPath(route, locale),
      locale: OG_LOCALE[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      images: [{ url: image, ...OG_SIZE, alt: imageAlt }],
    },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image, alt: imageAlt }] },
  };
}

export function sitemapEntries(base: URL): MetadataRoute.Sitemap {
  const absolute = (path: string) => new URL(path, base).toString();
  return INDEXED.map((route) => ({
    url: absolute(localizedPath(route, DEFAULT_LOCALE)),
    changeFrequency: route === "home" ? "weekly" : "monthly",
    priority: route === "home" ? 1 : route === "support" ? 0.5 : 0.3,
    ...(route === "home"
      ? {}
      : { alternates: { languages: Object.fromEntries(LOCALES.map((l) => [HTML_LANG[l], absolute(localizedPath(route, l))])) } }),
  }));
}
