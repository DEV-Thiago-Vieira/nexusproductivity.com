import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, type Locale } from "../locales.ts";
import en from "./en.ts";
import es from "./es.ts";
import pt, { type Dictionary } from "./pt.ts";

export type { Dictionary };

const DICTIONARIES: Record<Locale, Dictionary> = { en, pt, es };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}

export const LOCALE_NAMES: Record<Locale, string> = { en: "English", pt: "Português", es: "Español" };

export function localeCookie(locale: Locale): string {
  return `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`;
}
