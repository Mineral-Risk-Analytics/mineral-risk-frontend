/**
 * Public company profile — /intelligence/companies/[slug].
 *
 * Server component since the SSR/SEO pass (2026-11-30): profile fetched
 * here (ISR) so identity, exposure and footprint are in the first-paint
 * HTML with a per-company <title> and description. Unknown slugs 404
 * properly via notFound(); transient API errors fall back to
 * CompanyProfileClient's own fetch-and-retry path.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicCompany, type PublicCompanyProfile } from "@/lib/api/entities";
import { metaDescription, pageMetadata } from "@/lib/seo";
import { CompanyProfileClient } from "./CompanyProfileClient";

export const revalidate = 900;

type FetchResult = PublicCompanyProfile | "missing" | "error";

/** Underlying fetch() is memoized per-render, so generateMetadata and the
 *  page share one API call. */
async function fetchCompany(slug: string): Promise<FetchResult> {
  try {
    return await getPublicCompany(slug);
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
  const company = await fetchCompany(slug);
  if (company === "missing" || company === "error") {
    return { title: "Company | Mineral Risk Analytics", robots: { index: false } };
  }
  const materials = company.exposures
    .map((e) => e.material)
    .slice(0, 4)
    .join(", ");
  return pageMetadata({
    title: `${company.name} — Supply Chain Profile`,
    description: metaDescription(
      company.intro,
      `${company.name}: critical-mineral supply chain position, ` +
        (materials ? `material exposure (${materials}), ` : "material exposure, ") +
        "and facility footprint.",
    ),
    path: `/intelligence/companies/${company.slug}`,
  });
}

export default async function CompanyProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const company = await fetchCompany(slug);

  if (company === "missing") notFound();
  if (company === "error") {
    // Transient backend failure: let the client component retry.
    return <CompanyProfileClient initialCompany={null} />;
  }

  return <CompanyProfileClient initialCompany={company} />;
}
