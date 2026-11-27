import { gql } from '@apollo/client';
import { contentfulFetcher } from '@/lib/contentful-fetcher';
import type { SitemapSource } from '@/lib/seo';

/** Lightweight query: only the fields the sitemap needs (Contentful max 1000 per collection). */
const GET_SITEMAP_DATA = gql`
  query GetSitemapData {
    routeCollection(limit: 1000) {
      items {
        slug
        sys {
          id
          publishedAt
        }
      }
    }
    routeGroupCollection(limit: 1000) {
      items {
        slug
        sys {
          id
          publishedAt
        }
      }
    }
    collCollection(limit: 1000) {
      items {
        sys {
          id
          publishedAt
        }
      }
    }
    interestSpotCollection(limit: 1000, where: { type_contains_all: ["coffeStop"] }) {
      items {
        sys {
          id
          publishedAt
        }
      }
    }
  }
`;

type Item = { slug?: string | null; sys: { id: string; publishedAt?: string | null } } | null;
interface SitemapQuery {
  routeCollection?: { items: Item[] } | null;
  routeGroupCollection?: { items: Item[] } | null;
  collCollection?: { items: Item[] } | null;
  interestSpotCollection?: { items: Item[] } | null;
}

export async function getSitemapSource(): Promise<SitemapSource> {
  const data = await contentfulFetcher.queryFresh<SitemapQuery>(GET_SITEMAP_DATA);
  const items = (c?: { items: Item[] } | null) =>
    (c?.items ?? []).filter((i): i is NonNullable<Item> => Boolean(i));

  return {
    routes: items(data?.routeCollection).map((i) => ({ slug: i.slug, publishedAt: i.sys.publishedAt })),
    collections: items(data?.routeGroupCollection).map((i) => ({ slug: i.slug, publishedAt: i.sys.publishedAt })),
    puertos: items(data?.collCollection).map((i) => ({ id: i.sys.id, publishedAt: i.sys.publishedAt })),
    cafes: items(data?.interestSpotCollection).map((i) => ({ id: i.sys.id, publishedAt: i.sys.publishedAt })),
  };
}
