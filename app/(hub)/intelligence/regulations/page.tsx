/**
 * Public regulations browse — /intelligence/regulations.
 *
 * Server component since the SSR/SEO pass (2026-11-30): catalog fetched
 * here (ISR) so the browse rows are in the first-paint HTML; search and
 * theme-filter interactivity live in RegulationsClient.
 */

import type { Metadata } from "next";
import { listPublicRegulations } from "@/lib/api/entities";
import { pageMetadata } from "@/lib/seo";
import { RegulationsClient } from "./RegulationsClient";

export const revalidate = 900;

export const metadata: Metadata = pageMetadata({
  title: "Critical Mineral Regulations & Policy Tracker",
  description:
    "The regulatory and policy instruments shaping critical-mineral " +
    "supply chains — each mapped to the materials and geographies it " +
    "touches, with status, key dates, and scope.",
  path: "/intelligence/regulations",
});

export default async function RegulationsPage() {
  const regs = await listPublicRegulations()
    .then((res) => res.data)
    .catch(() => null);
  return <RegulationsClient initialRegs={regs} />;
}
