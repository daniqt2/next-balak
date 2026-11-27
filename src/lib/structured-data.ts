import { SITE_URL } from './agent-markdown';

/** Main product terms; each also appears in the homepage copy or title. */
export const HOME_KNOWS_ABOUT = [
  'Rutas de ciclismo',
  'Puertos de montaña',
  'Cafés para ciclistas',
  'Editor GPX',
];

export const HOME_TITLE = 'BALAK RIDE · Rutas de ciclismo, puertos y cafés';

export const HOME_DESCRIPTION =
  'Encuentra rutas de ciclismo de carretera con mapa, desnivel y GPX para descargar, puertos de montaña y cafés para parar. Rutas hechas por ciclistas.';

/** schema.org JSON-LD for the homepage: Organization + WebSite. */
export function homeJsonLd() {
  const orgId = `${SITE_URL}/#organization`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name: 'BALAK RIDE',
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/og-image.png`,
        image: `${SITE_URL}/og-image.png`,
        description:
          'Web hecha por ciclistas para ciclistas: rutas de ciclismo de carretera, puertos de montaña, paradas de café y un editor GPX para planificar el pacing.',
        email: 'balak.ride@gmail.com',
        sameAs: ['https://instagram.com/balak.ride'],
        knowsAbout: HOME_KNOWS_ABOUT,
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: 'BALAK RIDE',
        url: `${SITE_URL}/`,
        description: HOME_DESCRIPTION,
        inLanguage: 'es',
        keywords: HOME_KNOWS_ABOUT.join(', '),
        publisher: { '@id': orgId },
      },
    ],
  };
}

/** Serialize for a <script type="application/ld+json">, safe against `</script>`. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
