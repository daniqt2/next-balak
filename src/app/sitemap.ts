import type { MetadataRoute } from 'next';
import { buildSitemapEntries, type SitemapSource } from '@/lib/seo';
import { getSitemapSource } from '@/services/sitemap-service';

/** Regenerate hourly so newly published routes get listed without a redeploy. */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let source: SitemapSource = { routes: [], collections: [], puertos: [], cafes: [] };
  try {
    source = await getSitemapSource();
  } catch (error) {
    // Still publish the static pages if Contentful is unreachable.
    console.error('sitemap: Contentful fetch failed', error);
  }
  return buildSitemapEntries(source);
}
