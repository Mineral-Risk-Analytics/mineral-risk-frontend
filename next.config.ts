import type { NextConfig } from "next";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// Only the canonical production host may be indexed (SEO pass 2026-11-30).
// Must stay in sync with PROD_SITE_URL in lib/seo.ts — duplicated here
// because next.config runs outside the app's module graph.
const IS_PROD_SITE =
  process.env.NEXT_PUBLIC_SITE_URL === "https://www.mineralriskanalytics.com";

const nextConfig: NextConfig = {
  async headers() {
    if (IS_PROD_SITE) return [];
    // Dev domain / previews / local: hard noindex on every response,
    // belt-and-braces with the disallow-all robots.txt.
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  async rewrites() {
    return [
      // Insight-post images: article bodies embed relative
      // /content-assets/... URLs (see engine docx conversion pipeline).
      // Proxy them to the FastAPI backend so the same URLs work in the
      // admin preview and the public hub. Retire at R2 cutover (URLs
      // will point at the public bucket instead).
      {
        source: "/content-assets/:path*",
        destination: `${API_URL}/content-assets/:path*`,
      },
    ];
  },
};

export default nextConfig;
