/**
 * robots.txt (2026-11-30). Production host only: allow the public hub,
 * block the authed app surfaces. Every other deployment (dev domain,
 * previews, local) serves disallow-all so it can never be indexed or
 * cannibalize the canonical www host. Belt-and-braces with the
 * X-Robots-Tag header in next.config.ts.
 */

import type { MetadataRoute } from "next";
import { IS_INDEXABLE, SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  if (!IS_INDEXABLE) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/dashboard", "/data", "/login", "/api"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
