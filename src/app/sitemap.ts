import type { MetadataRoute } from "next";
import { sitemapEntries } from "@/i18n/seo.ts";
import { SITE_URL } from "@/shared/lib/site.ts";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries(SITE_URL);
}
