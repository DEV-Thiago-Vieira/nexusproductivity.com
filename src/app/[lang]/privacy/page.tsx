import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/features/legal/legal";
import { getDictionary } from "@/i18n/dictionaries/index.ts";
import { isLocale } from "@/i18n/locales.ts";
import { localeMetadata } from "../metadata";
import { PRIVACY } from "@/features/legal/privacy-content";

export function generateMetadata({ params }: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  return localeMetadata(params, "privacy", (meta) => ({ title: meta.privacy, description: meta.privacyDescription }));
}

export default async function PrivacyPage({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const related = { route: "terms", text: getDictionary(lang).common.terms } as const;
  return <LegalPage doc={PRIVACY[lang]} locale={lang} updated="2026-12-01" related={related} />;
}
