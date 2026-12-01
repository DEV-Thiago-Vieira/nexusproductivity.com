export const LOCALES = ["en", "pt", "es"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_COOKIE = "NEXUS_LOCALE";

export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const HTML_LANG: Record<Locale, string> = { en: "en", pt: "pt-BR", es: "es" };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

type Preference = { locale: Locale; q: number; index: number };

function parseQuality(params: string[]): number {
  const q = params.find((p) => p.trim().toLowerCase().startsWith("q="));
  if (!q) return 1;
  const raw = q.trim().slice(2);
  if (!/^\d(\.\d{0,3})?$/.test(raw)) return 0;
  return Math.min(1, Number(raw));
}

function preferences(header: string): Preference[] {
  return header
    .split(",")
    .map((entry, index) => {
      const [tag, ...params] = entry.split(";");
      const primary = tag.trim().split("-")[0].toLowerCase();
      return isLocale(primary) ? { locale: primary, q: parseQuality(params), index } : null;
    })
    .filter((p): p is Preference => p !== null && p.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
}

export function negotiateLocale({ cookie, acceptLanguage }: { cookie?: string | null; acceptLanguage?: string | null }): Locale {
  if (isLocale(cookie)) return cookie;
  return (acceptLanguage && preferences(acceptLanguage)[0]?.locale) || DEFAULT_LOCALE;
}
