import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SupportPage } from "@/features/support/support-page";
import { isLocale } from "@/i18n/locales.ts";
import { localeMetadata } from "../metadata";

export function generateMetadata({ params }: PageProps<"/[lang]/support">): Promise<Metadata> {
  return localeMetadata(params, "support", (meta) => ({ title: meta.support, description: meta.supportDescription }));
}

export default async function Support({ params }: PageProps<"/[lang]/support">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <SupportPage locale={lang} />;
}
