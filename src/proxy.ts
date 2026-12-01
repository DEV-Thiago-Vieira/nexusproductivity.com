import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, negotiateLocale } from "@/i18n/locales.ts";
import { resolveRoute } from "@/i18n/routing.ts";

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.includes(".")) return NextResponse.next();
  const locale = negotiateLocale({
    cookie: request.cookies.get(LOCALE_COOKIE)?.value,
    acceptLanguage: request.headers.get("accept-language"),
  });
  const decision = resolveRoute(request.nextUrl.pathname, locale);
  const url = request.nextUrl.clone();
  url.pathname = decision.pathname;
  if (decision.action === "rewrite") return NextResponse.rewrite(url);
  const response = NextResponse.redirect(url);
  if (decision.locale) {
    response.cookies.set(LOCALE_COOKIE, decision.locale, { path: "/", maxAge: LOCALE_COOKIE_MAX_AGE, sameSite: "lax" });
  }
  return response;
}

export const config = {
  matcher: ["/((?!api/|_next/|og/|icon/|apple-icon).*)"],
};
