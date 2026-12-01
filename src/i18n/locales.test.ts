import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_LOCALE, HTML_LANG, isLocale, LOCALE_COOKIE, LOCALES, negotiateLocale } from "./locales.ts";

test("exposes the supported locales with english as default", () => {
  assert.deepEqual([...LOCALES], ["en", "pt", "es"]);
  assert.equal(DEFAULT_LOCALE, "en");
  assert.equal(LOCALE_COOKIE, "NEXUS_LOCALE");
  assert.deepEqual(HTML_LANG, { en: "en", pt: "pt-BR", es: "es" });
});

test("isLocale accepts only exact supported codes", () => {
  assert.equal(isLocale("pt"), true);
  assert.equal(isLocale("es"), true);
  assert.equal(isLocale("PT"), false);
  assert.equal(isLocale("pt-BR"), false);
  assert.equal(isLocale("fr"), false);
  assert.equal(isLocale(undefined), false);
  assert.equal(isLocale(42), false);
});

test("a valid cookie wins over the header", () => {
  assert.equal(negotiateLocale({ cookie: "es", acceptLanguage: "pt-BR,pt;q=0.9" }), "es");
});

test("an invalid cookie is ignored", () => {
  assert.equal(negotiateLocale({ cookie: "fr", acceptLanguage: "pt-BR" }), "pt");
  assert.equal(negotiateLocale({ cookie: "", acceptLanguage: "es-MX" }), "es");
});

test("matches the header by primary subtag", () => {
  assert.equal(negotiateLocale({ acceptLanguage: "pt-BR" }), "pt");
  assert.equal(negotiateLocale({ acceptLanguage: "es-MX,es;q=0.9" }), "es");
  assert.equal(negotiateLocale({ acceptLanguage: "en-US,en;q=0.9" }), "en");
  assert.equal(negotiateLocale({ acceptLanguage: "PT-br" }), "pt");
});

test("respects q-values regardless of order", () => {
  assert.equal(negotiateLocale({ acceptLanguage: "en;q=0.5, es;q=0.8, pt;q=0.7" }), "es");
  assert.equal(negotiateLocale({ acceptLanguage: "fr-FR, fr;q=0.9, pt;q=0.4, en;q=0.3" }), "pt");
});

test("keeps header order between equal q-values", () => {
  assert.equal(negotiateLocale({ acceptLanguage: "es, pt" }), "es");
});

test("skips languages refused with q=0 and malformed entries", () => {
  assert.equal(negotiateLocale({ acceptLanguage: "pt;q=0, es;q=abc, en;q=0.1" }), "en");
  assert.equal(negotiateLocale({ acceptLanguage: ";;, ,es" }), "es");
});

test("falls back to english when nothing matches", () => {
  assert.equal(negotiateLocale({}), "en");
  assert.equal(negotiateLocale({ cookie: null, acceptLanguage: null }), "en");
  assert.equal(negotiateLocale({ acceptLanguage: "fr-FR,de;q=0.8,*;q=0.5" }), "en");
});
