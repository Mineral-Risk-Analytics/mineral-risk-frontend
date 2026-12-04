/**
 * Public material profile — /intelligence/materials/[slug].
 *
 * Server component since the SSR/SEO pass (2026-11-30): profile + live
 * signals fetched here in parallel (ISR) so the concentration story is
 * in the first-paint HTML with a per-material <title> and description.
 * Unknown slugs 404 properly via notFound(); transient API errors fall
 * back to MaterialProfileClient's own fetch-and-retry path.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getPublicMaterial,
  listPublicEvents,
  type PublicMaterialProfile,
} from "@/lib/api/entities";
import { pageMetadata } from "@/lib/seo";
import { MaterialProfileClient } from "./MaterialProfileClient";

export const revalidate = 900;

type FetchResult = PublicMaterialProfile | "missing" | "error";

/** Underlying fetch() is memoized per-render, so generateMetadata and the
 *  page share one API call. */
async function fetchProfile(slug: string): Promise<FetchResult> {
  try {
    return await getPublicMaterial(slug);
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
  const profile = await fetchProfile(slug);
  if (profile === "missing" || profile === "error") {
    return { title: "Material | Mineral Risk Analytics", robots: { index: false } };
  }
  return pageMetadata({
    title: `${profile.name} — Supply Risk Profile`,
    description:
      `${profile.name} structural supply risk: ${profile.band.label}. ` +
      "Where supply is concentrated by processing stage, the regulations " +
      "that govern it, and the live signals we track.",
    path: `/intelligence/materials/${profile.slug}`,
  });
}

export default async function MaterialProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [profile, events] = await Promise.all([
    fetchProfile(slug),
    listPublicEvents({ material_slug: slug, limit: 8 })
      .then((ev) => ev.data)
      .catch(() => null),
  ]);

  if (profile === "missing") notFound();
  if (profile === "error") {
    // Transient backend failure: let the client component retry.
    return <MaterialProfileClient initialProfile={null} initialEvents={null} />;
  }

  return (
    <MaterialProfileClient initialProfile={profile} initialEvents={events} />
  );
}
