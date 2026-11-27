/**
 * Markdown content negotiation for AI agents.
 *
 * Requests with `Accept: text/markdown` (preferred over text/html) get a
 * Markdown version of known pages, and a Markdown 404 for unknown paths.
 * Browsers keep getting the normal HTML. Used by `src/proxy.ts`.
 */

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://www.balakride.com'
).replace(/\/$/, '');

export const MARKDOWN_CONTENT_TYPE = 'text/markdown; charset=utf-8';

/** Quality value of a media range in an Accept header (0 if absent). */
function qualityOf(accept: string, type: string): number {
  let best = 0;
  let bestSpecificity = -1;
  const [major] = type.split('/');

  for (const part of accept.split(',')) {
    const [rawRange, ...params] = part.trim().split(';');
    const range = rawRange.trim().toLowerCase();
    if (!range) continue;

    let specificity: number;
    if (range === type) specificity = 2;
    else if (range === `${major}/*`) specificity = 1;
    else if (range === '*/*') specificity = 0;
    else continue;

    let q = 1;
    for (const param of params) {
      const [key, value] = param.trim().split('=');
      if (key?.trim().toLowerCase() === 'q') {
        const parsed = Number.parseFloat(value);
        q = Number.isFinite(parsed) ? parsed : 0;
      }
    }

    if (specificity > bestSpecificity) {
      bestSpecificity = specificity;
      best = q;
    }
  }
  return best;
}

/**
 * True when the client explicitly asks for Markdown and ranks it at least as
 * high as HTML. Wildcards alone (`*\/*`) never select Markdown, so browsers
 * and generic clients keep receiving HTML.
 */
export function prefersMarkdown(accept: string | null | undefined): boolean {
  if (!accept) return false;
  const explicit = accept
    .toLowerCase()
    .split(',')
    .some((part) => part.trim().split(';')[0].trim() === 'text/markdown');
  if (!explicit) return false;

  const markdownQ = qualityOf(accept, 'text/markdown');
  return markdownQ > 0 && markdownQ >= qualityOf(accept, 'text/html');
}

const footer = `---

- Índice para agentes: ${SITE_URL}/llms.txt
- Contacto: balak.ride@gmail.com · Instagram: https://instagram.com/balak.ride
`;

const HOME_MARKDOWN = `# BALAK RIDE — Rutas de ciclismo, puertos de montaña y cafés

> BALAK RIDE es una web hecha por ciclistas para ciclistas: compartimos nuestras rutas de ciclismo de carretera favoritas, puertos de montaña y paradas de café. Contenido en español.

## Qué encontrarás

- [Rutas](${SITE_URL}/rutas): rutas de ciclismo de carretera con distancia, desnivel, perfil de elevación, mapa y descarga GPX.
- [Puertos](${SITE_URL}/puertos): puertos de montaña con sus datos de subida.
- [Donde parar](${SITE_URL}/coffee-spots): cafés y paradas para reponer fuerzas durante la ruta.
- [Colaboradores](${SITE_URL}/colaboradores): marcas y proyectos que comparten nuestra forma de entender el ciclismo.
- [Sobre nosotros](${SITE_URL}/about-us): quiénes somos.
- [Editor GPX](https://gpx.balakride.com/): marca puntos clave, planifica el pacing por vatios (zonas Z1-Z7 a partir de tu FTP) y exporta tiras imprimibles para el manillar.

## Descubre nuestras rutas favoritas

Y los mejores sitios para reponer fuerzas.

## ¿Qué significa BALAK?

BALAK nace de una palabra del maya yucateco con varios significados, pero todos conectan con la misma idea: el movimiento. Se relaciona con volver, regresar, dar la vuelta, y con el acto de rodar, el giro constante de una rueda. Rodar sin prisa, volver a los mismos lugares, repetir rutas y dar vueltas sin un destino fijo.

## Nosotros

Creado por ciclistas para ciclistas. Somos un grupo de 3 amigos apasionados por la bici de carretera. Nos encanta subir puertos míticos, pero también descubrir esas carreteras escondidas que casi nadie conoce.

${footer}`;

const PAGE_MARKDOWN: Record<string, string> = {
  '/': HOME_MARKDOWN,
  '/rutas': `# Rutas — BALAK RIDE

Colecciones de rutas de ciclismo de carretera seleccionadas por BALAK RIDE, agrupadas por zona o tema, con mapa y filtros. Cada colección enlaza a sus rutas, y cada ruta tiene su propia página con distancia, desnivel, perfil de elevación, mapa, puertos y cafés en el camino, y archivo GPX descargable.

- Ver el listado completo con filtros: ${SITE_URL}/rutas

${footer}`,
  '/puertos': `# Puertos — BALAK RIDE

Puertos de montaña para ciclismo de carretera. Cada puerto tiene su página con datos de la subida y las rutas que lo incluyen.

- Listado de puertos: ${SITE_URL}/puertos
- Rutas que pasan por ellos: ${SITE_URL}/rutas

${footer}`,
  '/coffee-spots': `# Cafés — BALAK RIDE

Paradas de café recomendadas para ciclistas: sitios donde reponer fuerzas durante la ruta.

- Listado de cafés: ${SITE_URL}/coffee-spots
- Rutas que pasan por ellos: ${SITE_URL}/rutas

${footer}`,
  '/about-us': `# Nosotros — BALAK RIDE

Creado por ciclistas para ciclistas. Somos un grupo de 3 amigos apasionados por la bici de carretera. Nos encanta subir puertos míticos que todo ciclista sueña con tachar de su lista, pero también descubrir esas carreteras escondidas que casi nadie conoce.

${footer}`,
  '/colaboradores': `# Colaboradores — BALAK RIDE

Marcas y proyectos que comparten nuestra forma de entender el ciclismo.

${footer}`,
};

/** Detail pages whose content lives in Contentful; served as HTML only. */
const DYNAMIC_ROUTE_PATTERNS = [
  /^\/ruta\/[^/]+$/,
  /^\/route\/[^/]+$/,
  /^\/puerto\/[^/]+$/,
  /^\/coffee\/[^/]+$/,
  /^\/coleccion-rutas\/[^/]+$/,
  /^\/scroll-test$/,
];

export function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.replace(/\/+$/, '') || '/';
  }
  return pathname;
}

export type MarkdownResolution =
  | { kind: 'page'; body: string }
  | { kind: 'not-found'; body: string }
  | { kind: 'passthrough' };

export function notFoundMarkdown(pathname: string): string {
  return `# 404 — Página no encontrada

No existe ninguna página en \`${pathname}\` en BALAK RIDE. Puede que se haya movido o que la URL esté mal escrita.

Prueba con:

- [Inicio](${SITE_URL}/)
- [Rutas](${SITE_URL}/rutas)
- [Puertos](${SITE_URL}/puertos)
- [Cafés](${SITE_URL}/coffee-spots)
- [Índice para agentes (llms.txt)](${SITE_URL}/llms.txt)
`;
}

/** Decide what a Markdown-preferring request to `pathname` should receive. */
export function resolveMarkdown(pathname: string): MarkdownResolution {
  const path = normalizePath(pathname);
  const page = PAGE_MARKDOWN[path];
  if (page) return { kind: 'page', body: page };
  if (DYNAMIC_ROUTE_PATTERNS.some((re) => re.test(path))) {
    return { kind: 'passthrough' };
  }
  return { kind: 'not-found', body: notFoundMarkdown(path) };
}
