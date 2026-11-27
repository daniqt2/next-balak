import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/agent-markdown';
import { AI_CRAWLERS } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/api/', '/scroll-test'] },
      // Explicitly welcome AI search/answer crawlers so routes can be cited.
      { userAgent: AI_CRAWLERS, allow: '/', disallow: ['/api/', '/scroll-test'] },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
