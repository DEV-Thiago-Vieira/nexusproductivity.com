import { DEFAULT_LOCALE, HTML_LANG, isLocale, LOCALES, type Locale } from "./locales.ts";

export type RouteKey = "home" | "login" | "settings" | "privacy" | "terms" | "status" | "support" | "changelog";

export const ROUTES: readonly RouteKey[] = ["home", "login", "settings", "privacy", "terms", "status", "support", "changelog"];

const SLUGS: Record<RouteKey, Record<Locale, string>> = {
  home: { en: "", pt: "", es: "" },
  login: { en: "login", pt: "entrar", es: "acceder" },
  settings: { en: "settings", pt: "configuracoes", es: "configuracion" },
  privacy: { en: "privacy", pt: "privacidade", es: "privacidad" },
  terms: { en: "terms", pt: "termos", es: "terminos" },
  status: { en: "status", pt: "status", es: "estado" },
  support: { en: "support", pt: "apoiar", es: "apoyar" },
  changelog: { en: "changelog", pt: "novidades", es: "novedades" },
};

export type RouteDecision =
  | { action: "rewrite"; pathname: string }
  | { action: "redirect"; pathname: string; locale?: Locale };

export function localizedPath(route: RouteKey, locale: Locale): string {
  return `/${SLUGS[route][locale]}`;
}

function routeFromSlug(slug: string): RouteKey | null {
  const lower = slug.toLowerCase();
  return ROUTES.find((route) => route !== "home" && LOCALES.some((locale) => SLUGS[route][locale] === lower)) ?? null;
}

const segmentsOf = (pathname: string) => pathname.split("/").filter(Boolean);

export function routeFromPathname(pathname: string): { locale: Locale | null; route: RouteKey | null } {
  const segments = segmentsOf(pathname);
  const first = segments[0]?.toLowerCase();
  const locale = isLocale(first) ? first : null;
  const rest = locale ? segments.slice(1) : segments;
  if (rest.length === 0) return { locale, route: "home" };
  return { locale, route: rest.length === 1 ? routeFromSlug(rest[0]) : null };
}

const folderPath = (route: RouteKey, locale: Locale) => (route === "home" ? `/${locale}` : `/${locale}/${SLUGS[route].en}`);

export function resolveRoute(pathname: string, locale: Locale): RouteDecision {
  const { locale: prefix, route } = routeFromPathname(pathname);
  const segments = segmentsOf(pathname);
  if (prefix) {
    const target = route ? localizedPath(route, prefix) : `/${segments.slice(1).join("/")}`;
    return { action: "redirect", pathname: target, locale: prefix };
  }
  if (!route) return { action: "rewrite", pathname: `/${locale}/${segments.join("/")}` };
  const target = localizedPath(route, locale);
  if (pathname.replace(/\/{2,}/g, "/") !== target) return { action: "redirect", pathname: target };
  return { action: "rewrite", pathname: folderPath(route, locale) };
}

export function switchLocalePath(pathname: string, to: Locale): string {
  return localizedPath(routeFromPathname(pathname).route ?? "home", to);
}

export function alternateLanguages(route: RouteKey): Record<string, string> {
  const fallback = { "x-default": localizedPath(route, DEFAULT_LOCALE) };
  if (route === "home") return fallback;
  return { ...Object.fromEntries(LOCALES.map((locale) => [HTML_LANG[locale], localizedPath(route, locale)])), ...fallback };
}
