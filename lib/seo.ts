/**
 * SEO constants + helpers for the public intelligence hub (2026-11-30).
 *
 * Canonical host: NEXT_PUBLIC_SITE_URL, set per Vercel environment —
 *   Production: https://www.mineralriskanalytics.com
 *   Dev:        https://dev.mineralriskanalytics.com
 * Only the production host is indexable: robots.ts serves disallow-all and
 * next.config.ts adds X-Robots-Tag: noindex everywhere else (unset counts
 * as non-indexable, so local/preview builds can never leak into Google).
 *
 * All public pages build their <head> through pageMetadata() so titles,
 * canonicals, and OG/Twitter cards stay consistent. Full titles are
 * constructed here deliberately — no Next title template — so the
 * methodology page's existing self-branded title keeps rendering as-is.
 */

import type { Metadata } from "next";

export const PROD_SITE_URL = "https://www.mineralriskanalytics.com";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? PROD_SITE_URL;

/** True only on the production deployment — gates robots/indexing. */
export const IS_INDEXABLE = process.env.NEXT_PUBLIC_SITE_URL === PROD_SITE_URL;

export const SITE_NAME = "Mineral Risk Analytics";

export const SITE_DESCRIPTION =
  "Regulatory and supply chain risk analysis for critical battery minerals. " +
  "Lithium, cobalt, graphite, nickel — concentration risk, geopolitical " +
  "trade, and compliance signals tracked by our scoring engine.";

/** Resolve a path or possibly-relative URL against the canonical host. */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

interface PageMetadataInput {
  /** Page title WITHOUT the site suffix; suffix is appended here. */
  title: string;
  description: string;
  /** Canonical path, e.g. "/intelligence/materials/lithium". */
  path: string;
  /** Absolute or site-relative OG image; omitted → no og:image tag. */
  ogImage?: string | null;
  /** OpenGraph type — "article" for insight posts, default "website". */
  ogType?: "website" | "article";
  publishedTime?: string | null;
}

export function pageMetadata(input: PageMetadataInput): Metadata {
  const title = `${input.title} | ${SITE_NAME}`;
  const url = absoluteUrl(input.path);
  const images = input.ogImage ? [{ url: absoluteUrl(input.ogImage) }] : undefined;
  const base = { title, description: input.description, url, siteName: SITE_NAME };
  // Built per-branch: Next's OpenGraph type is a union discriminated on
  // `type`, and only the article member carries publishedTime.
  const openGraph: Metadata["openGraph"] =
    input.ogType === "article"
      ? {
          ...base,
          type: "article",
          ...(input.publishedTime ? { publishedTime: input.publishedTime } : {}),
          ...(images ? { images } : {}),
        }
      : { ...base, type: "website", ...(images ? { images } : {}) };
  return {
    title,
    description: input.description,
    alternates: { canonical: url },
    openGraph,
    twitter: {
      card: input.ogImage ? "summary_large_image" : "summary",
      title,
      description: input.description,
      ...(images ? { images: images.map((i) => i.url) } : {}),
    },
  };
}

/** Trim free text into a meta-description-sized string. */
export function metaDescription(
  text: string | null | undefined,
  fallback: string,
): string {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  if (!t) return fallback;
  return t.length > 160 ? `${t.slice(0, 157).trimEnd()}…` : t;
}

// ---------------------------------------------------------------------------
// JSON-LD builders — render via:
//   <script type="application/ld+json"
//           dangerouslySetInnerHTML={{ __html: JSON.stringify(x) }} />
// ---------------------------------------------------------------------------

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
  };
}

export function articleJsonLd(input: {
  title: string;
  description: string;
  path: string;
  author: string | null;
  publishedAt: string | null;
  heroImageUrl: string | null;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.title,
    description: input.description,
    url: absoluteUrl(input.path),
    mainEntityOfPage: absoluteUrl(input.path),
    ...(input.publishedAt ? { datePublished: input.publishedAt } : {}),
    ...(input.author
      ? { author: { "@type": "Person", name: input.author } }
      : {}),
    ...(input.heroImageUrl
      ? { image: [absoluteUrl(input.heroImageUrl)] }
      : {}),
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  };
}
