import { NextResponse, type NextRequest } from 'next/server';
import {
  MARKDOWN_CONTENT_TYPE,
  prefersMarkdown,
  resolveMarkdown,
} from './lib/agent-markdown';

/**
 * Markdown content negotiation (acceptmarkdown.com): agents sending
 * `Accept: text/markdown` get Markdown; everyone else gets the usual HTML.
 * Markdown responses carry `Vary: Accept`. HTML responses get it appended too,
 * though Next replaces the header on prerendered pages; the proxy runs before
 * Vercel's cache, so Markdown requests never receive a cached HTML page.
 */
export function proxy(request: NextRequest) {
  const accept = request.headers.get('accept');

  if (prefersMarkdown(accept)) {
    const resolution = resolveMarkdown(request.nextUrl.pathname);
    if (resolution.kind !== 'passthrough') {
      return new NextResponse(
        request.method === 'HEAD' ? null : resolution.body,
        {
          status: resolution.kind === 'page' ? 200 : 404,
          headers: {
            'Content-Type': MARKDOWN_CONTENT_TYPE,
            Vary: 'Accept',
            'Cache-Control':
              resolution.kind === 'page'
                ? 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400'
                : 'no-store',
          },
        }
      );
    }
  }

  const response = NextResponse.next();
  response.headers.append('Vary', 'Accept');
  return response;
}

export const config = {
  // Pages only: skip API routes, Next internals and any file with an extension
  // (llms.txt, images, icons…).
  matcher: ['/((?!api/|_next/|_vercel/|.*\\.[^/]+$).*)'],
};
