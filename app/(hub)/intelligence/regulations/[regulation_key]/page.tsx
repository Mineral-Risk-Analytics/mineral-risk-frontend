/**
 * Public regulation detail — /intelligence/regulations/[regulation_key].
 *
 * Server component since the SSR/SEO pass (2026-11-30): regulation
 * fetched here (ISR) so the editorial sections, timeline and scope are
 * in the first-paint HTML with a per-regulation <title> and description.
 * Unknown/unverified keys 404 properly via notFound(); transient API
 * errors fall back to RegulationProfileClient's own fetch-and-retry path.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getPublicRegulation,
  type PublicRegulationDetail,
} from "@/lib/api/entities";
import { metaDescription, pageMetadata } from "@/lib/seo";
import { RegulationProfileClient } from "./RegulationProfileClient";

export const revalidate = 900;

type FetchResult = PublicRegulationDetail | "missing" | "error";

/** Underlying fetch() is memoized per-render, so generateMetadata and the
 *  page share one API call. */
async function fetchRegulation(key: string): Promise<FetchResult> {
  try {
    return await getPublicRegulation(key);
  } catch (e) {
    return (e as Error).message === "404" ? "missing" : "error";
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ regulation_key: string }>;
}): Promise<Metadata> {
  const { regulation_key } = await params;
  const reg = await fetchRegulation(decodeURIComponent(regulation_key));
  if (reg === "missing" || reg === "error") {
    return { title: "Regulation | Mineral Risk Analytics", robots: { index: false } };
  }
  const name = reg.title ?? reg.regulation_key;
  return pageMetadata({
    title: `${name} — Regulation Profile`,
    description: metaDescription(
      reg.editorial?.standfirst ?? reg.summary,
      `${name}: status, key dates, and the materials and geographies in scope.`,
    ),
    path: `/intelligence/regulations/${encodeURIComponent(reg.regulation_key)}`,
  });
}

export default async function RegulationDetailPage({
  params,
}: {
  params: Promise<{ regulation_key: string }>;
}) {
  const { regulation_key } = await params;
  const reg = await fetchRegulation(decodeURIComponent(regulation_key));

  if (reg === "missing") notFound();
  if (reg === "error") {
    // Transient backend failure: let the client component retry.
    return <RegulationProfileClient initialReg={null} />;
  }

  return <RegulationProfileClient initialReg={reg} />;
}
