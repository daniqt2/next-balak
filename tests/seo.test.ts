import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_CRAWLERS,
  absoluteUrl,
  breadcrumbJsonLd,
  buildSitemapEntries,
  cafeDescription,
  cafeTitle,
  collectionDescription,
  collectionPath,
  collectionTitle,
  decodeParam,
  placeJsonLd,
  puertoTitle,
  routeDescription,
  routeJsonLd,
  routePath,
  routeTitle,
  truncate,
} from '../src/lib/seo';
import robots from '../src/app/robots';

const route = {
  title: 'Antenas Corta',
  slug: 'antenas-corta',
  description: 'Subida a las antenas por carretera tranquila con vistas a la sierra.',
  length: 62,
  elevation: 1100.4,
  startLocationName: 'Collado Villalba',
  endLocationName: 'Collado Villalba',
  imageUrl: 'https://images.ctfassets.net/x/hero.jpg',
  gpxUrl: 'https://assets.ctfassets.net/x/route.gpx',
  publishedAt: '2026-01-02T00:00:00.000Z',
  stops: [
    { name: 'Puerto de Navacerrada', lat: 40.79, lon: -4.0, type: 'puerto' as const },
    { name: 'Café El Puerto', lat: 40.7, lon: -4.01, type: 'cafe' as const },
  ],
};

describe('slug paths', () => {
  it('encodes unsafe slugs and decodes params back', () => {
    assert.equal(routePath('Día 1'), '/ruta/D%C3%ADa%201');
    assert.equal(collectionPath('madrid-oeste'), '/coleccion-rutas/madrid-oeste');
    assert.equal(decodeParam('D%C3%ADa%201'), 'Día 1');
    assert.equal(decodeParam('antenas-corta'), 'antenas-corta');
    assert.equal(decodeParam('100%'), '100%');
  });

  it('uses encoded slugs in the sitemap and route JSON-LD', () => {
    const [entry] = buildSitemapEntries({ routes: [{ slug: 'Día 1' }], collections: [], puertos: [], cafes: [] }).filter((e) => e.url.includes('/ruta/'));
    assert.equal(entry.url, absoluteUrl('/ruta/D%C3%ADa%201'));
    assert.equal(routeJsonLd({ title: 'x', slug: 'Día 1' }).url, absoluteUrl('/ruta/D%C3%ADa%201'));
  });
});

describe('truncate', () => {
  it('keeps short text and cuts long text at a word with an ellipsis', () => {
    assert.equal(truncate('  hola   mundo '), 'hola mundo');
    const out = truncate('palabra '.repeat(40), 50);
    assert.ok(out.length <= 50);
    assert.ok(out.endsWith('palabra…'));
  });
});

describe('route SEO', () => {
  it('puts the name, "ruta en bici" and metrics in the title', () => {
    assert.equal(routeTitle(route), 'Antenas Corta: ruta en bici de 62 km y 1100.4 m de desnivel');
    assert.equal(routeTitle({ title: 'X' }), 'X: ruta de ciclismo');
  });

  it('builds a description with start place and metrics within 160 chars', () => {
    const d = routeDescription(route);
    assert.ok(d.startsWith('Ruta de ciclismo Antenas Corta desde Collado Villalba: 62 km'));
    assert.ok(d.length <= 160);
    assert.ok(routeDescription({ title: 'X' }).includes('GPX'));
  });

  it('emits TouristTrip JSON-LD with distance, elevation, itinerary and GPX', () => {
    const ld = routeJsonLd(route);
    assert.equal(ld['@type'], 'TouristTrip');
    assert.equal(ld.url, absoluteUrl('/ruta/antenas-corta'));
    assert.deepEqual(
      ld.additionalProperty?.map((p) => (p ? [p.name, p.value] : null)),
      [['Distancia', 62], ['Desnivel positivo', 1100.4]]
    );
    const names = ld.itinerary?.itemListElement.map((e) => (e.item as { name: string }).name);
    // start place + 2 stops; end equal to start is not repeated
    assert.deepEqual(names, ['Collado Villalba', 'Puerto de Navacerrada', 'Café El Puerto']);
    assert.equal(ld.subjectOf?.contentUrl, route.gpxUrl);
    assert.doesNotThrow(() => JSON.parse(JSON.stringify(ld)));
  });

  it('omits empty optional fields', () => {
    const ld = JSON.parse(JSON.stringify(routeJsonLd({ title: 'X', slug: 'x' })));
    assert.equal(ld.additionalProperty, undefined);
    assert.equal(ld.itinerary, undefined);
    assert.equal(ld.subjectOf, undefined);
  });
});

describe('other detail pages', () => {
  it('collection, puerto and café titles/descriptions carry search terms', () => {
    assert.equal(collectionTitle('Madrid Oeste'), 'Madrid Oeste: rutas de ciclismo');
    assert.match(collectionDescription('Madrid Oeste', null), /^Rutas de ciclismo en Madrid Oeste/);
    assert.equal(puertoTitle('Navacerrada'), 'Navacerrada en bici: subida y rutas');
    assert.equal(cafeTitle('La Fonda', 'Rascafría'), 'La Fonda (Rascafría): café para ciclistas');
    assert.equal(cafeTitle('La Fonda', null), 'La Fonda: café para ciclistas');
    assert.ok(cafeDescription('La Fonda', 'Rascafría', 'x'.repeat(300)).length <= 160);
  });

  it('place JSON-LD includes geo and Spanish locality when known', () => {
    const ld = placeJsonLd({ type: 'CafeOrCoffeeShop', name: 'La Fonda', path: '/coffee/abc', lat: 1, lon: 2, locationName: 'Rascafría' });
    assert.equal(ld['@type'], 'CafeOrCoffeeShop');
    assert.deepEqual(ld.geo, { '@type': 'GeoCoordinates', latitude: 1, longitude: 2 });
    assert.equal(ld.address?.addressCountry, 'ES');
    assert.equal(placeJsonLd({ type: 'Place', name: 'x', path: '/puerto/x' }).geo, undefined);
  });

  it('breadcrumbs start at Inicio with absolute URLs', () => {
    const ld = breadcrumbJsonLd([{ name: 'Rutas', path: '/rutas' }]);
    assert.deepEqual(
      ld.itemListElement.map((e) => [e.position, e.name, e.item]),
      [[1, 'Inicio', absoluteUrl('/')], [2, 'Rutas', absoluteUrl('/rutas')]]
    );
  });
});

describe('sitemap', () => {
  const entries = buildSitemapEntries({
    routes: [{ slug: 'antenas-corta', publishedAt: '2026-01-02' }, { slug: null }, { slug: 'antenas-corta' }],
    collections: [{ slug: 'madrid-oeste' }],
    puertos: [{ id: 'abc' }],
    cafes: [{ id: 'def' }],
  });
  const urls = entries.map((e) => e.url);

  it('lists static pages and every detail page once, skipping empty slugs', () => {
    for (const path of ['/', '/rutas', '/puertos', '/coffee-spots', '/ruta/antenas-corta', '/coleccion-rutas/madrid-oeste', '/puerto/abc', '/coffee/def']) {
      assert.ok(urls.includes(absoluteUrl(path)), path);
    }
    assert.equal(new Set(urls).size, urls.length);
    assert.ok(!urls.some((u) => u.includes('null') || u.includes('undefined')));
    assert.ok(!urls.some((u) => u.includes('/route/') || u.includes('/api/')));
  });

  it('keeps lastModified from Contentful and absolute https URLs', () => {
    assert.equal(entries.find((e) => e.url.endsWith('/ruta/antenas-corta'))?.lastModified, '2026-01-02');
    assert.ok(urls.every((u) => u.startsWith('https://')));
  });
});

describe('robots', () => {
  const r = robots();
  it('points to the sitemap and allows crawling, except API routes', () => {
    assert.equal(r.sitemap, absoluteUrl('/sitemap.xml'));
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
    const all = rules.find((x) => x.userAgent === '*');
    assert.equal(all?.allow, '/');
    assert.ok((all?.disallow as string[]).includes('/api/'));
  });
  it('explicitly allows AI search crawlers', () => {
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
    const ai = rules.find((x) => Array.isArray(x.userAgent));
    for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'OAI-SearchBot']) {
      assert.ok(AI_CRAWLERS.includes(bot));
      assert.ok((ai?.userAgent as string[]).includes(bot));
    }
  });
});
