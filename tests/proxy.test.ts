import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { config, proxy } from '../src/proxy';

const request = (path: string, accept?: string, method = 'GET') =>
  new NextRequest(`https://www.balakride.com${path}`, {
    method,
    headers: accept ? { accept } : {},
  });

describe('proxy', () => {
  it('returns Markdown with Vary: Accept for the homepage', async () => {
    const res = proxy(request('/', 'text/markdown'));
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'text/markdown; charset=utf-8');
    assert.equal(res.headers.get('vary'), 'Accept');
    assert.match(await res.text(), /^# BALAK RIDE/);
  });

  it('passes HTML requests through and adds Vary: Accept', () => {
    for (const accept of ['text/html', undefined]) {
      const res = proxy(request('/', accept));
      assert.equal(res.headers.get('x-middleware-next'), '1');
      assert.equal(res.headers.get('vary'), 'Accept');
      assert.equal(res.headers.get('content-type'), null);
    }
  });

  it('returns a Markdown 404 for unknown paths when Markdown is requested', async () => {
    const res = proxy(request('/__ora-404-probe-4vueckiu', 'text/markdown'));
    assert.equal(res.status, 404);
    assert.equal(res.headers.get('content-type'), 'text/markdown; charset=utf-8');
    assert.equal(res.headers.get('vary'), 'Accept');
    assert.match(await res.text(), /llms\.txt/);
  });

  it('lets detail pages render as HTML even for Markdown requests', () => {
    const res = proxy(request('/ruta/some-route', 'text/markdown'));
    assert.equal(res.headers.get('x-middleware-next'), '1');
  });

  it('sends headers but no body for HEAD', async () => {
    const res = proxy(request('/', 'text/markdown', 'HEAD'));
    assert.equal(res.status, 200);
    assert.equal(await res.text(), '');
  });

  it('matches pages but not API routes, Next internals or static files', () => {
    const matcher = new RegExp(`^${config.matcher[0]}$`);
    for (const path of ['/', '/rutas', '/ruta/x', '/__ora-404-probe']) {
      assert.ok(matcher.test(path), path);
    }
    for (const path of ['/api/gpx', '/_next/static/a.js', '/llms.txt', '/og-image.png']) {
      assert.ok(!matcher.test(path), path);
    }
  });
});
