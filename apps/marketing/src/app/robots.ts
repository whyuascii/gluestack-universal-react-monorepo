import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

// Static export: prerender robots.txt at build time.
export const dynamic = "force-static";

/**
 * robots.txt — allow public marketing pages, advertise the sitemap.
 * TODO: add Disallow rules for any private/internal paths you host here.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // TODO: disallow authenticated/app routes if they ever share this origin.
        disallow: [],
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url,
  };
}
