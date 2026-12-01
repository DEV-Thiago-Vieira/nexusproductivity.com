import type { MetadataRoute } from "next";
import { SITE_URL } from "@/shared/lib/site.ts";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/og/"] },
    sitemap: new URL("/sitemap.xml", SITE_URL).toString(),
  };
}
