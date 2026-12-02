import { test } from "node:test";
import assert from "node:assert/strict";
import { isIndexed, ogImagePath, pageSeo, sitemapEntries } from "./seo.ts";

const text = { title: "Privacy Policy · Nexus", description: "Which data Nexus collects.", imageAlt: "Nexus" };

test("only home, support, privacy and terms are indexed by search engines", () => {
  assert.deepEqual(
    (["home", "login", "settings", "privacy", "terms", "status", "support"] as const).filter(isIndexed),
    ["home", "privacy", "terms", "support"],
  );
});

test("private pages ask for noindex but allow following links", () => {
  assert.deepEqual(pageSeo("settings", "pt", text).robots, { index: false, follow: true });
  assert.deepEqual(pageSeo("login", "en", text).robots, { index: false, follow: true });
  assert.equal(pageSeo("privacy", "pt", text).robots, undefined);
});

test("open graph and twitter use the title, description, language and the language's image", () => {
  const seo = pageSeo("privacy", "pt", text);
  assert.deepEqual(seo.openGraph, {
    type: "website",
    siteName: "Nexus",
    title: text.title,
    description: text.description,
    url: "/privacidade",
    locale: "pt_BR",
    alternateLocale: ["en_US", "es_ES"],
    images: [{ url: "/og/pt", width: 1200, height: 630, alt: "Nexus" }],
  });
  assert.deepEqual(seo.twitter, {
    card: "summary_large_image",
    title: text.title,
    description: text.description,
    images: [{ url: "/og/pt", alt: "Nexus" }],
  });
  assert.equal(ogImagePath("es"), "/og/es");
});

test("the sitemap lists only public pages, with each language's versions", () => {
  const entries = sitemapEntries(new URL("https://nexus.example"));
  assert.deepEqual(
    entries.map((e) => e.url),
    ["https://nexus.example/", "https://nexus.example/support", "https://nexus.example/privacy", "https://nexus.example/terms"],
  );
  assert.deepEqual(entries[2].alternates?.languages, {
    en: "https://nexus.example/privacy",
    "pt-BR": "https://nexus.example/privacidade",
    es: "https://nexus.example/privacidad",
  });
  assert.equal(entries[0].alternates, undefined);
});
