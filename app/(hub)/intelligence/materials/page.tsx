/**
 * Public materials index — /intelligence/materials.
 *
 * Server component since the SSR/SEO pass (2026-11-30): catalog fetched
 * here (ISR) so the browse rows are in the first-paint HTML; search and
 * band-filter interactivity live in MaterialsClient.
 */

import type { Metadata } from "next";
import { listPublicMaterials } from "@/lib/api/entities";
import { pageMetadata } from "@/lib/seo";
import { MaterialsClient } from "./MaterialsClient";

export const revalidate = 900;

export const metadata: Metadata = pageMetadata({
  title: "Critical Mineral Risk Ratings by Material",
  description:
    "Structural supply risk profiles for battery and critical minerals — " +
    "lithium, cobalt, graphite, nickel and more. Where supply is " +
    "concentrated, the rules that govern it, and the signals we track.",
  path: "/intelligence/materials",
});

export default async function MaterialsPage() {
  const items = await listPublicMaterials().catch(() => null);
  return <MaterialsClient initialItems={items} />;
}
