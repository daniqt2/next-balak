import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SITE_URL,
  normalizePath,
  prefersMarkdown,
  resolveMarkdown,
} from '../src/lib/agent-markdown';

describe('prefersMarkdown', () => {
  it('selects Markdown when explicitly requested', () => {
    assert.equal(prefersMarkdown('text/markdown'), true);
    assert.equal(prefersMarkdown('text/markdown, text/html;q=0.9'), true);
    assert.equal(prefersMarkdown('text/markdown;q=1, */*;q=0.1'), true);
    assert.equal(prefersMarkdown('TEXT/MARKDOWN'), true);
  });

  it('keeps HTML for browsers, wildcards and missing headers', () => {
    assert.equal(prefersMarkdown(null), false);
    assert.equal(prefersMarkdown(''), false);
    assert.equal(prefersMarkdown('*/*'), false);
    assert.equal(prefersMarkdown('text/*'), false);
    assert.equal(
      prefersMarkdown(
        'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      ),
      false
    );
    assert.equal(prefersMarkdown('text/html, text/markdown;q=0.5'), false);
    assert.equal(prefersMarkdown('text/markdown;q=0'), false);
  });
});

describe('resolveMarkdown', () => {
  it('serves the homepage as non-empty Markdown with an H1', () => {
    const result = resolveMarkdown('/');
    assert.equal(result.kind, 'page');
    assert.ok(result.kind === 'page' && result.body.startsWith('# BALAK RIDE'));
    assert.ok(result.kind === 'page' && result.body.includes(`${SITE_URL}/llms.txt`));
  });

  it('serves main section pages, tolerating a trailing slash', () => {
    for (const path of ['/rutas', '/rutas/', '/puertos', '/coffee-spots', '/about-us', '/colaboradores']) {
      assert.equal(resolveMarkdown(path).kind, 'page', path);
    }
  });

  it('passes Contentful detail pages through to HTML', () => {
    for (const path of ['/ruta/la-morcuera', '/route/x', '/puerto/abc', '/coffee/abc', '/coleccion-rutas/x']) {
      assert.equal(resolveMarkdown(path).kind, 'passthrough', path);
    }
  });

  it('returns a Markdown 404 with explanation and llms.txt link for unknown paths', () => {
    const result = resolveMarkdown('/__ora-404-probe-4vueckiu');
    assert.equal(result.kind, 'not-found');
    if (result.kind !== 'not-found') return;
    assert.ok(result.body.length >= 20);
    assert.match(result.body, /^# 404/);
    assert.ok(result.body.includes('/__ora-404-probe-4vueckiu'));
    assert.ok(result.body.includes(`${SITE_URL}/llms.txt`));
    assert.equal(resolveMarkdown('/ruta/a/b').kind, 'not-found');
  });

  it('normalizes trailing slashes but keeps the root', () => {
    assert.equal(normalizePath('/'), '/');
    assert.equal(normalizePath('/rutas//'), '/rutas');
  });
});
