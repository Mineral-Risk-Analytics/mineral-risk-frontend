/**
 * Public insight-post article — /intelligence/[slug].
 *
 * Server component since the SSR/SEO pass (2026-11-30): the post and its
 * related signals are fetched here (ISR) so the full article body, a
 * per-article <title>/description/OG card (hero image included), and
 * Article JSON-LD are all in the HTML Google and link previews see.
 * A true 404 from the API becomes notFound() — a real 404 status, not a
 * soft client-side "not found" message. Transient API errors fall back
 * to ArticleClient's own fetch-and-retry path.
 *
 * Public API GET /intelligence/posts/{slug} only returns status='published'
 * (drafts / archived → 404).
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicPost, type PublicInsightPost } from "@/lib/api/hub-insights";
import { listPublicEvents, type PublicEventItem } from "@/lib/api/entities";
import { articleJsonLd, metaDescription, pageMetadata } from "@/lib/seo";
import { ArticleClient } from "./ArticleClient";

export const revalidate = 300;

type FetchResult = PublicInsightPost | "missing" | "error";

/** Underlying fetch() is memoized per-render, so generateMetadata and the
 *  page share one API call. */
async function fetchPost(slug: string): Promise<FetchResult> {
  try {
    return await getPublicPost(slug);
  } catch (e) {
    return (e as Error).message === "404" ? "missing" : "error";
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await fetchPost(slug);
  if (post === "missing" || post === "error") {
    return { title: "Article | Mineral Risk Analytics", robots: { index: false } };
  }
  return pageMetadata({
    title: post.title,
    description: metaDescription(
      post.summary,
      `${post.title} — critical-mineral supply chain analysis from Mineral Risk Analytics.`,
    ),
    path: `/intelligence/${post.slug}`,
    ogImage: post.hero_image_url,
    ogType: "article",
    publishedTime: post.published_at,
  });
}

/** Related signals, same merge the client fallback uses: recent triaged
 *  events sharing the article's first two material tags. */
async function fetchRelatedSignals(
  post: PublicInsightPost,
): Promise<PublicEventItem[]> {
  const mats = (post.materials ?? []).slice(0, 2);
  if (!mats.length) return [];
  const pages = await Promise.all(
    mats.map((m) => listPublicEvents({ material: m, limit: 4 }).catch(() => null)),
  );
  const seen = new Set<number>();
  const merged: PublicEventItem[] = [];
  for (const pg of pages) {
    for (const ev of pg?.data ?? []) {
      if (!seen.has(ev.id)) {
        seen.add(ev.id);
        merged.push(ev);
      }
    }
  }
  merged.sort((a, b) => (b.event_date ?? "").localeCompare(a.event_date ?? ""));
  return merged.slice(0, 6);
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await fetchPost(slug);

  if (post === "missing") notFound();
  if (post === "error") {
    // Transient backend failure: let the client component retry.
    return <ArticleClient initialPost={null} initialSignals={null} />;
  }

  const signals = await fetchRelatedSignals(post);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            articleJsonLd({
              title: post.title,
              description: metaDescription(post.summary, post.title),
              path: `/intelligence/${post.slug}`,
              author: post.author,
              publishedAt: post.published_at,
              heroImageUrl: post.hero_image_url,
            }),
          ),
        }}
      />
      <ArticleClient initialPost={post} initialSignals={signals} />
    </>
  );
}
