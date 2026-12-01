import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/features/legal/legal";
import { getDictionary } from "@/i18n/dictionaries/index.ts";
import { isLocale } from "@/i18n/locales.ts";
import { localeMetadata } from "../metadata";
import { TERMS } from "@/features/legal/terms-content";

export function generateMetadata({ params }: PageProps<"/[lang]/terms">): Promise<Metadata> {
  return localeMetadata(params, "terms", (meta) => ({ title: meta.terms, description: meta.termsDescription }));
}

export default async function TermsPage({ params }: PageProps<"/[lang]/terms">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const related = { route: "privacy", text: getDictionary(lang).common.privacyPolicy } as const;
  return <LegalPage doc={TERMS[lang]} locale={lang} updated="2026-12-01" related={related} />;
}
