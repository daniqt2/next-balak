import type { Metadata } from 'next';
import { getRouteGroupBySlugCached } from '@/lib/contentful-cache';
import { notFound } from 'next/navigation';
import RouteGroupHero from '@/components/heroes/RouteGroupHero';
import RouteGroupRoutesGrid from '@/components/grids/RouteGroupRoutesGrid';
import AnimatedSection from '@/components/ui/AnimatedSection';
import RichTextRenderer from '@/components/ui/RichTextRenderer';
import type { Route } from '@/contentful-types';
import PageHeader from '@/components/headers/pageHeader';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import {
  breadcrumbJsonLd,
  collectionDescription,
  collectionPath,
  collectionTitle,
  decodeParam,
} from '@/lib/seo';
import { serializeJsonLd } from '@/lib/structured-data';
import RouteGroupMultiGPXMap from '@/components/maps/RouteGroupMultiGPXMap';

/** Revalidate every 10 min so new routes in the collection appear without redeploy */
export const revalidate = 600;

interface RouteGroupDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: RouteGroupDetailPageProps): Promise<Metadata> {
  const slug = decodeParam((await params).slug);
  try {
    const data = await getRouteGroupBySlugCached(slug);
    const routeGroup = data?.routeGroupCollection?.items?.[0];
    if (!routeGroup) notFound();
    const title = collectionTitle(routeGroup.title);
    const description = collectionDescription(
      routeGroup.title,
      typeof routeGroup.description === 'string' ? routeGroup.description : null
    );
    const canonical = collectionPath(routeGroup.slug ?? slug);
    return {
      title,
      description,
      alternates: { canonical },
      openGraph: { title: `${title} | BALAK RIDE`, description, url: canonical },
    };
  } catch {
    notFound();
  }
}

export default async function RouteGroupDetailPage({
  params,
}: RouteGroupDetailPageProps) {
  const slug = decodeParam((await params).slug);
  try {
    const data = await getRouteGroupBySlugCached(slug);
    const routeGroup = data?.routeGroupCollection?.items?.[0];

    if (!routeGroup) {
      notFound();
    }

    return (
      <div className="min-h-screen" style={{ paddingTop: '64px' }}>
        <RouteGroupHero routeGroup={routeGroup} />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd([
            { name: 'Rutas', path: '/rutas' },
            {
              name: routeGroup.title ?? 'Colección',
              path: collectionPath(routeGroup.slug ?? slug),
            },
          ])) }}
        />
        <Breadcrumbs
          items={[
            { label: 'Rutas', href: '/rutas' },
            { label: routeGroup.title ?? 'Colección' },
          ]}
          backHref="/rutas"
        />
        <div className="container mx-auto px-4 py-8">
          {routeGroup.description && (
            <PageHeader
              title=""
              description={routeGroup.description}
              variant="secondary"
            />
          )}

          {(() => {
            const routeTracks = (routeGroup.routesCollection?.items ?? [])
              .filter(Boolean)
              .filter((r) => r?.gpx?.url)
              .map((r) => ({
                slug: r!.slug!,
                title: r!.title!,
                gpxUrl: r!.gpx!.url!,
              }));
            return routeTracks.length > 0 ? (
              <RouteGroupMultiGPXMap routes={routeTracks} height="480px" />
            ) : null;
          })()}

          {routeGroup.routesCollection?.items &&
            routeGroup.routesCollection.items.length > 0 && (
              <RouteGroupRoutesGrid
                routes={
                  routeGroup.routesCollection.items.filter(Boolean) as Route[]
                }
                subtitle={`${routeGroup.routesCollection.total} rutas`}
                emptyMessage="No routes found in this trip"
              />
            )}
        </div>
      </div>
    );
  } catch (error) {
    console.error('Error fetching route group:', error);
    notFound();
  }
}
