/**
 * Public intelligence hub feed — /intelligence.
 *
 * Server component since the SSR/SEO pass (2026-11-30): fetches the feed
 * and live signals here (ISR, revalidate below) so the first paint —
 * and what Google indexes — is the full feed HTML, not a skeleton. All
 * interactivity (tabs, additive tab visibility) lives in FeedClient,
 * which falls back to client-side fetching only if these fetches failed.
 * ISR also shields the free-tier Railway API: visitors hit the Vercel
 * cache, not the backend, between regenerations.
 */

import type { Metadata } from "next";
import { listPublicEvents } from "@/lib/api/entities";
import { listPublicPosts } from "@/lib/api/hub-insights";
import { pageMetadata, SITE_DESCRIPTION } from "@/lib/seo";
import { FeedClient } from "./FeedClient";

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  title: "Intelligence Hub — Critical Mineral Supply Chain Risk",
  description: SITE_DESCRIPTION,
  path: "/intelligence",
});

export default async function IntelligencePage() {
  const [posts, signals] = await Promise.all([
    listPublicPosts(50)
      .then((r) => r.data ?? [])
      .catch(() => null),
    listPublicEvents({ limit: 15 })
      .then((r) => r.data)
      .catch(() => null),
  ]);

  return <FeedClient initialPosts={posts} initialSignals={signals} />;
}
