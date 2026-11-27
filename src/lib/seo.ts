/**
 * Search-engine helpers: page titles/descriptions, canonical URLs, schema.org
 * JSON-LD for detail pages and sitemap entries. Pure functions, no fetching.
 */
import { SITE_URL } from './agent-markdown';
import { formatMetric } from './route-utils';

export const SITE_NAME = 'BALAK RIDE';

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Path for a route detail page; slugs may contain spaces/accents. */
export function routePath(slug: string): string {
  return `/ruta/${encodeURIComponent(slug)}`;
}

export function collectionPath(slug: string): string {
  return `/coleccion-rutas/${encodeURIComponent(slug)}`;
}

/** Dynamic params can arrive still percent-encoded; decode safely. */
export function decodeParam(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Cut at a word boundary so meta descriptions stay within ~160 chars. */
export function truncate(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–-]+$/, '')}…`;
}

type Maybe<T> = T | null | undefined;

const hasNumber = (n: Maybe<number>): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n > 0;

// ---------------------------------------------------------------- routes

export interface RouteSeoInput {
  title?: Maybe<string>;
  slug?: Maybe<string>;
  description?: Maybe<string>;
  length?: Maybe<number>;
  elevation?: Maybe<number>;
  startLocationName?: Maybe<string>;
  endLocationName?: Maybe<string>;
  imageUrl?: Maybe<string>;
  gpxUrl?: Maybe<string>;
  publishedAt?: Maybe<string>;
  stops?: { name: string; lat?: Maybe<number>; lon?: Maybe<number>; type: 'puerto' | 'cafe' }[];
}

function routeMetrics(route: RouteSeoInput): string {
  const parts: string[] = [];
  if (hasNumber(route.length)) parts.push(`${formatMetric(route.length)} km`);
  if (hasNumber(route.elevation)) parts.push(`${formatMetric(route.elevation)} m de desnivel`);
  return parts.join(' y ');
}

/** e.g. "Antenas Corta: ruta en bici de 62 km y 1100 m de desnivel" */
export function routeTitle(route: RouteSeoInput): string {
  const name = route.title?.trim() || 'Ruta';
  const metrics = routeMetrics(route);
  return metrics ? `${name}: ruta en bici de ${metrics}` : `${name}: ruta de ciclismo`;
}

export function routeDescription(route: RouteSeoInput): string {
  const name = route.title?.trim() || 'esta ruta';
  const from = route.startLocationName?.trim();
  const metrics = routeMetrics(route);
  let lead = `Ruta de ciclismo ${name}`;
  if (from) lead += ` desde ${from}`;
  lead += metrics ? `: ${metrics}.` : '.';
  const rest = route.description?.trim()
    ? ` ${route.description.trim()}`
    : ' Mapa, perfil de elevación, GPX y paradas de café.';
  return truncate(lead + rest);
}

function geo(lat: Maybe<number>, lon: Maybe<number>) {
  return typeof lat === 'number' && typeof lon === 'number'
    ? { '@type': 'GeoCoordinates', latitude: lat, longitude: lon }
    : undefined;
}

export function routeJsonLd(route: RouteSeoInput) {
  const url = absoluteUrl(routePath(route.slug ?? ''));
  const properties = [
    hasNumber(route.length) && {
      '@type': 'PropertyValue',
      name: 'Distancia',
      value: route.length,
      unitCode: 'KMT',
      unitText: 'km',
    },
    hasNumber(route.elevation) && {
      '@type': 'PropertyValue',
      name: 'Desnivel positivo',
      value: route.elevation,
      unitCode: 'MTR',
      unitText: 'm',
    },
  ].filter(Boolean);

  const places = [
    route.startLocationName && { '@type': 'Place', name: route.startLocationName },
    ...(route.stops ?? []).map((stop) => ({
      '@type': stop.type === 'cafe' ? 'CafeOrCoffeeShop' : 'Place',
      name: stop.name,
      geo: geo(stop.lat, stop.lon),
    })),
    route.endLocationName &&
      route.endLocationName !== route.startLocationName && {
        '@type': 'Place',
        name: route.endLocationName,
      },
  ].filter(Boolean);

  return {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    '@id': `${url}#route`,
    name: route.title,
    description: routeDescription(route),
    url,
    image: route.imageUrl || undefined,
    inLanguage: 'es',
    touristType: 'Ciclistas de carretera',
    datePublished: route.publishedAt || undefined,
    additionalProperty: properties.length ? properties : undefined,
    itinerary: places.length
      ? {
          '@type': 'ItemList',
          itemListElement: places.map((item, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item,
          })),
        }
      : undefined,
    subjectOf: route.gpxUrl
      ? { '@type': 'DataDownload', encodingFormat: 'application/gpx+xml', contentUrl: route.gpxUrl }
      : undefined,
    provider: { '@id': `${SITE_URL}/#organization` },
  };
}

// --------------------------------------------------------- other details

export function collectionTitle(name: Maybe<string>): string {
  return `${name?.trim() || 'Colección'}: rutas de ciclismo`;
}

export function collectionDescription(name: Maybe<string>, description: Maybe<string>): string {
  const n = name?.trim() || 'esta zona';
  return truncate(
    description?.trim()
      ? `Rutas de ciclismo en ${n}. ${description.trim()}`
      : `Rutas de ciclismo en ${n}: distancia, desnivel, mapa, GPX y paradas de café.`
  );
}

export function puertoTitle(name: Maybe<string>): string {
  return `${name?.trim() || 'Puerto'} en bici: subida y rutas`;
}

export function puertoDescription(name: Maybe<string>): string {
  return truncate(
    `Subir ${name?.trim() || 'este puerto'} en bici de carretera: vertientes, longitud, desnivel, pendiente media, dificultad y rutas de ciclismo que lo incluyen.`
  );
}

export function cafeTitle(name: Maybe<string>, locationName: Maybe<string>): string {
  const n = name?.trim() || 'Café';
  return locationName?.trim() ? `${n} (${locationName.trim()}): café para ciclistas` : `${n}: café para ciclistas`;
}

export function cafeDescription(
  name: Maybe<string>,
  locationName: Maybe<string>,
  description: Maybe<string>
): string {
  const n = name?.trim() || 'Esta parada';
  const where = locationName?.trim() ? ` en ${locationName.trim()}` : '';
  return truncate(
    `${n}${where}: parada de café para ciclistas. ${description?.trim() || 'Ubicación y rutas de ciclismo que pasan por aquí.'}`
  );
}

export function placeJsonLd(input: {
  type: 'Place' | 'CafeOrCoffeeShop';
  name: Maybe<string>;
  path: string;
  description?: Maybe<string>;
  lat?: Maybe<number>;
  lon?: Maybe<number>;
  imageUrl?: Maybe<string>;
  locationName?: Maybe<string>;
}) {
  const url = absoluteUrl(input.path);
  return {
    '@context': 'https://schema.org',
    '@type': input.type,
    '@id': `${url}#place`,
    name: input.name,
    url,
    description: input.description || undefined,
    image: input.imageUrl || undefined,
    geo: geo(input.lat, input.lon),
    address: input.locationName
      ? { '@type': 'PostalAddress', addressLocality: input.locationName, addressCountry: 'ES' }
      : undefined,
  };
}

/** Breadcrumb trail; the first crumb (Inicio) is added automatically. */
export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  const trail = [{ name: 'Inicio', path: '/' }, ...items];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((crumb, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

// ---------------------------------------------------------------- sitemap

export const STATIC_PAGES: { path: string; priority: number }[] = [
  { path: '/', priority: 1 },
  { path: '/rutas', priority: 0.9 },
  { path: '/puertos', priority: 0.8 },
  { path: '/coffee-spots', priority: 0.7 },
  { path: '/about-us', priority: 0.4 },
  { path: '/colaboradores', priority: 0.3 },
];

export interface SitemapSource {
  routes: { slug?: Maybe<string>; publishedAt?: Maybe<string> }[];
  collections: { slug?: Maybe<string>; publishedAt?: Maybe<string> }[];
  puertos: { id?: Maybe<string>; publishedAt?: Maybe<string> }[];
  cafes: { id?: Maybe<string>; publishedAt?: Maybe<string> }[];
}

export interface SitemapEntry {
  url: string;
  lastModified?: string;
  changeFrequency: 'weekly' | 'monthly';
  priority: number;
}

export function buildSitemapEntries(source: SitemapSource): SitemapEntry[] {
  const seen = new Set<string>();
  const entries: SitemapEntry[] = [];
  const add = (path: string, priority: number, publishedAt?: Maybe<string>, changeFrequency: SitemapEntry['changeFrequency'] = 'monthly') => {
    const url = absoluteUrl(path);
    if (seen.has(url)) return;
    seen.add(url);
    entries.push({ url, lastModified: publishedAt || undefined, changeFrequency, priority });
  };

  for (const page of STATIC_PAGES) add(page.path, page.priority, undefined, 'weekly');
  for (const r of source.routes) if (r.slug) add(routePath(r.slug), 0.8, r.publishedAt);
  for (const c of source.collections) if (c.slug) add(collectionPath(c.slug), 0.7, c.publishedAt);
  for (const p of source.puertos) if (p.id) add(`/puerto/${encodeURIComponent(p.id)}`, 0.6, p.publishedAt);
  for (const c of source.cafes) if (c.id) add(`/coffee/${encodeURIComponent(c.id)}`, 0.5, c.publishedAt);
  return entries;
}

// ----------------------------------------------------------------- robots

/** AI search/answer crawlers we explicitly welcome (GEO). */
export const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
];
