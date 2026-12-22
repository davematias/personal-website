import type { MetadataRoute } from "next";

import { getSiteContent } from "@/content/site-content";
import { buildSitemap } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const content = await getSiteContent();
  return buildSitemap(process.env, content.projects);
}
