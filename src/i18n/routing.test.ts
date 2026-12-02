import { test } from "node:test";
import assert from "node:assert/strict";
import { alternateLanguages, localizedPath, resolveRoute, routeFromPathname, switchLocalePath, type RouteKey } from "./routing.ts";
import type { Locale } from "./locales.ts";

const TABLE: Record<RouteKey, Record<Locale, string>> = {
  home: { en: "/", pt: "/", es: "/" },
  login: { en: "/login", pt: "/entrar", es: "/acceder" },
  settings: { en: "/settings", pt: "/configuracoes", es: "/configuracion" },
  privacy: { en: "/privacy", pt: "/privacidade", es: "/privacidad" },
  terms: { en: "/terms", pt: "/termos", es: "/terminos" },
  status: { en: "/status", pt: "/status", es: "/estado" },
  changelog: { en: "/changelog", pt: "/novidades", es: "/novedades" },
  support: { en: "/support", pt: "/apoiar", es: "/apoyar" },
};

const FOLDER: Record<RouteKey, string> = { home: "", login: "/login", settings: "/settings", privacy: "/privacy", terms: "/terms", status: "/status", support: "/support", changelog: "/changelog" };

const entries = Object.entries(TABLE) as [RouteKey, Record<Locale, string>][];

const LOCALES = ["en", "pt", "es"] as const;

test("localizedPath has no locale prefix", () => {
  for (const [route, paths] of entries) {
    for (const locale of LOCALES) assert.equal(localizedPath(route, locale), paths[locale]);
  }
});

test("the visitor's localized path rewrites to the locale folder", () => {
  for (const [route, paths] of entries) {
    for (const locale of LOCALES) {
      assert.deepEqual(resolveRoute(paths[locale], locale), { action: "rewrite", pathname: `/${locale}${FOLDER[route]}` });
    }
  }
});

test("a slug from another language redirects to the visitor's language", () => {
  assert.deepEqual(resolveRoute("/privacy", "pt"), { action: "redirect", pathname: "/privacidade" });
  assert.deepEqual(resolveRoute("/entrar", "en"), { action: "redirect", pathname: "/login" });
  assert.deepEqual(resolveRoute("/configuracoes", "es"), { action: "redirect", pathname: "/configuracion" });
  assert.deepEqual(resolveRoute("/termos", "es"), { action: "redirect", pathname: "/terminos" });
});

test("a locale prefix is hidden: redirects without it and remembers the language", () => {
  assert.deepEqual(resolveRoute("/en/privacy", "pt"), { action: "redirect", pathname: "/privacy", locale: "en" });
  assert.deepEqual(resolveRoute("/pt/privacy", "en"), { action: "redirect", pathname: "/privacidade", locale: "pt" });
  assert.deepEqual(resolveRoute("/pt/termos", "en"), { action: "redirect", pathname: "/termos", locale: "pt" });
  assert.deepEqual(resolveRoute("/es", "en"), { action: "redirect", pathname: "/", locale: "es" });
  assert.deepEqual(resolveRoute("/PT/Entrar/", "en"), { action: "redirect", pathname: "/entrar", locale: "pt" });
});

test("trailing slashes and casing redirect to the canonical form", () => {
  assert.deepEqual(resolveRoute("/Configuracoes", "pt"), { action: "redirect", pathname: "/configuracoes" });
  assert.deepEqual(resolveRoute("/privacy/", "en"), { action: "redirect", pathname: "/privacy" });
  assert.deepEqual(resolveRoute("//", "es"), { action: "rewrite", pathname: "/es" });
});

test("unknown paths are rewritten into the visitor's locale for a localized 404", () => {
  assert.deepEqual(resolveRoute("/nada", "pt"), { action: "rewrite", pathname: "/pt/nada" });
  assert.deepEqual(resolveRoute("/fr/x", "en"), { action: "rewrite", pathname: "/en/fr/x" });
  assert.deepEqual(resolveRoute("/entrar/extra", "es"), { action: "rewrite", pathname: "/es/entrar/extra" });
  assert.deepEqual(resolveRoute("/pt/nada", "en"), { action: "redirect", pathname: "/nada", locale: "pt" });
});

test("routeFromPathname reads the route with or without a prefix", () => {
  assert.deepEqual(routeFromPathname("/pt/entrar"), { locale: "pt", route: "login" });
  assert.deepEqual(routeFromPathname("/privacidad"), { locale: null, route: "privacy" });
  assert.deepEqual(routeFromPathname("/"), { locale: null, route: "home" });
  assert.deepEqual(routeFromPathname("/nada"), { locale: null, route: null });
});

test("switchLocalePath keeps the page and swaps the language", () => {
  assert.equal(switchLocalePath("/configuracoes", "es"), "/configuracion");
  assert.equal(switchLocalePath("/login", "pt"), "/entrar");
  assert.equal(switchLocalePath("/privacidad/", "pt"), "/privacidade");
  assert.equal(switchLocalePath("/termos", "en"), "/terms");
  assert.equal(switchLocalePath("/", "pt"), "/");
  assert.equal(switchLocalePath("/nada", "en"), "/");
});

test("alternateLanguages lists every locale by html lang with english as x-default", () => {
  assert.deepEqual(alternateLanguages("settings"), {
    en: "/settings",
    "pt-BR": "/configuracoes",
    es: "/configuracion",
    "x-default": "/settings",
  });
});

test("home has a single url for every language, so only x-default is listed", () => {
  assert.deepEqual(alternateLanguages("home"), { "x-default": "/" });
});

test("status page shares the slug in en and pt and is translated in es", () => {
  assert.deepEqual(resolveRoute("/status", "es"), { action: "redirect", pathname: "/estado" });
  assert.deepEqual(resolveRoute("/estado", "pt"), { action: "redirect", pathname: "/status" });
  assert.deepEqual(resolveRoute("/status", "pt"), { action: "rewrite", pathname: "/pt/status" });
});
