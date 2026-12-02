import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { parseChangelog } from "@/features/changelog/changelog.ts";
import { ChangelogPage } from "@/features/changelog/changelog-page";
import { isLocale, type Locale } from "@/i18n/locales.ts";
import { localeMetadata } from "../metadata";

export function generateMetadata({ params }: PageProps<"/[lang]/changelog">): Promise<Metadata> {
  return localeMetadata(params, "changelog", (meta) => ({ title: meta.changelog }));
}

const SOURCES: Record<Locale, () => Promise<string>> = {
  en: () => readFile(path.join(process.cwd(), "CHANGELOG.md"), "utf8"),
  pt: () => readFile(path.join(process.cwd(), "CHANGELOG.pt-BR.md"), "utf8"),
  es: () => readFile(path.join(process.cwd(), "CHANGELOG.es.md"), "utf8"),
};

async function loadReleases(locale: Locale) {
  "use cache";
  return parseChangelog(await SOURCES[locale]());
}

export default async function Changelog({ params }: PageProps<"/[lang]/changelog">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <ChangelogPage releases={await loadReleases(lang)} locale={lang} />;
}
