import { test } from "node:test";
import assert from "node:assert/strict";
import { LOCALES } from "../locales.ts";
import { getDictionary, LOCALE_NAMES, localeCookie } from "./index.ts";

const shape = (value: unknown): unknown => {
  if (Array.isArray(value)) return `array:${value.length}`;
  if (typeof value === "function") return `function:${value.length}`;
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  }
  return typeof value;
};

test("getDictionary: every language has the same keys, lists and functions as Portuguese", () => {
  const reference = shape(getDictionary("pt"));
  for (const locale of LOCALES) assert.deepEqual(shape(getDictionary(locale)), reference, locale);
});

test("getDictionary: returns each language's text", () => {
  assert.equal(getDictionary("pt").nav.today, "Hoje");
  assert.equal(getDictionary("en").nav.today, "Today");
  assert.equal(getDictionary("es").nav.today, "Hoy");
  assert.equal(getDictionary("en").common.days(1), "1 day");
  assert.equal(getDictionary("es").common.days(2), "2 días");
});

test("no text is empty", () => {
  const empty = (value: unknown, path: string): string[] => {
    if (typeof value === "string") return value.trim() === "" ? [path] : [];
    if (typeof value === "object" && value !== null) return Object.entries(value).flatMap(([k, v]) => empty(v, `${path}.${k}`));
    return [];
  };
  for (const locale of LOCALES) assert.deepEqual(empty(getDictionary(locale), locale), []);
});

test("LOCALE_NAMES: each language in its own language", () => {
  assert.deepEqual(LOCALE_NAMES, { en: "English", pt: "Português", es: "Español" });
});

test("localeCookie: stores the language for a year across the site", () => {
  assert.equal(localeCookie("es"), "NEXUS_LOCALE=es; path=/; max-age=31536000; SameSite=Lax");
});
