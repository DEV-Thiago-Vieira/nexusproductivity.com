"use client";

import { createContext, use, useCallback, type ReactNode } from "react";
import { getDictionary, localeCookie, type Dictionary } from "@/i18n/dictionaries/index.ts";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/locales.ts";
import { localizedPath, switchLocalePath, type RouteKey } from "@/i18n/routing.ts";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export function useLocale(): Locale {
  return use(LocaleContext);
}

export function useT(): Dictionary {
  return getDictionary(useLocale());
}

export function useLocalePath(): (route: RouteKey) => string {
  const locale = useLocale();
  return useCallback((route: RouteKey) => localizedPath(route, locale), [locale]);
}

export function switchLocale(pathname: string, to: Locale) {
  document.cookie = localeCookie(to);
  window.location.assign(switchLocalePath(pathname, to));
}
