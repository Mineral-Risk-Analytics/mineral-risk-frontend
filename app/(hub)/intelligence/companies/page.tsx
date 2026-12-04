/**
 * Public companies browse — /intelligence/companies.
 *
 * Server component since the SSR/SEO pass (2026-11-30): catalog fetched
 * here (ISR) so the browse rows are in the first-paint HTML; search and
 * stage-filter interactivity live in CompaniesClient.
 */

import type { Metadata } from "next";
import { listPublicCompanies } from "@/lib/api/entities";
import { pageMetadata } from "@/lib/seo";
import { CompaniesClient } from "./CompaniesClient";

export const revalidate = 900;

export const metadata: Metadata = pageMetadata({
  title: "Companies in the Critical Mineral Supply Chain",
  description:
    "Company profiles across the critical-mineral value chain — " +
    "supply-chain positions, material exposure, and facility footprints " +
    "from mining through refining to cells and OEMs.",
  path: "/intelligence/companies",
});

export default async function CompaniesPage() {
  const companies = await listPublicCompanies()
    .then((res) => res.data)
    .catch(() => null);
  return <CompaniesClient initialCompanies={companies} />;
}
