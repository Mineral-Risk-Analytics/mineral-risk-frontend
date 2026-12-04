/**
 * sitemap.xml (2026-11-30) — static hub routes + every public slug the
 * API exposes (materials, companies, regulations, published posts).
 * Each catalog fetch is independently fault-tolerant: if the API is
 * unreachable the sitemap still serves the static routes rather than
 * erroring, so a transient backend blip can't break crawling.
 * Regenerated at most hourly (ISR).
 */

import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import {
  listPublicCompanies,
  listPublicMaterials,
  listPublicRegulations,
} from "@/lib/api/entities";
import { listPublicPosts } from "@/lib/api/hub-insights";

export const revalidate = 3600;

function entry(
  path: string,
  lastModified?: string | null,
): MetadataRoute.Sitemap[number] {
  return {
    url: `${SITE_URL}${path}`,
    ...(lastModified ? { lastModified: new Date(lastModified) } : {}),
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    entry("/intelligence"),
    entry("/intelligence/materials"),
    entry("/intelligence/companies"),
    entry("/intelligence/regulations"),
    entry("/intelligence/methodology"),
  ];

  const [posts, materials, companies, regulations] = await Promise.all([
    listPublicPosts(100).catch(() => null),
    listPublicMaterials().catch(() => null),
    listPublicCompanies().catch(() => null),
    listPublicRegulations().catch(() => null),
  ]);

  for (const p of posts?.data ?? []) {
    entries.push(entry(`/intelligence/${p.slug}`, p.published_at));
  }
  for (const m of materials ?? []) {
    entries.push(entry(`/intelligence/materials/${m.slug}`));
  }
  for (const c of companies?.data ?? []) {
    entries.push(entry(`/intelligence/companies/${c.slug}`));
  }
  for (const r of regulations?.data ?? []) {
    entries.push(
      entry(`/intelligence/regulations/${encodeURIComponent(r.regulation_key)}`),
    );
  }

  return entries;
}
