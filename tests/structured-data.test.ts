import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  HOME_KNOWS_ABOUT,
  HOME_TITLE,
  homeJsonLd,
  serializeJsonLd,
} from '../src/lib/structured-data';

describe('homepage JSON-LD', () => {
  const data = homeJsonLd();
  const [org, site] = data['@graph'];

  it('describes the Organization with identity fields', () => {
    assert.equal(data['@context'], 'https://schema.org');
    assert.equal(org['@type'], 'Organization');
    assert.equal(org.name, 'BALAK RIDE');
    assert.match(org.url, /^https:\/\//);
    assert.ok(org.description.length > 20);
    assert.deepEqual(org.sameAs, ['https://instagram.com/balak.ride']);
    assert.deepEqual(org.knowsAbout, HOME_KNOWS_ABOUT);
  });

  it('describes the WebSite and links it to the publisher', () => {
    assert.equal(site['@type'], 'WebSite');
    assert.deepEqual(site.publisher, { '@id': org['@id'] });
  });

  it('serializes as valid JSON that cannot close the script tag', () => {
    const json = serializeJsonLd({ x: '</script><b>' });
    assert.ok(!json.includes('</script>'));
    assert.deepEqual(JSON.parse(json), { x: '</script><b>' });
  });

  it('uses product terms that appear in the title or homepage copy', () => {
    assert.match(HOME_TITLE, /BALAK RIDE/);
    assert.match(HOME_TITLE, /Rutas de ciclismo/);
  });
});

describe('public/llms.txt', () => {
  const text = readFileSync(new URL('../public/llms.txt', import.meta.url), 'utf8');

  it('follows the llms.txt layout: H1, blockquote summary, H2 link sections', () => {
    const lines = text.split('\n');
    assert.match(lines[0], /^# BALAK RIDE$/);
    assert.ok(lines.find((l) => l.trim())?.startsWith('# '));
    assert.ok(text.includes('\n> '));
    assert.match(text, /^## Main pages$/m);
    assert.match(text, /^- \[Rutas\]\(https:\/\/www\.balakride\.com\/rutas\)/m);
  });

  it('has a When to use section with concrete jobs', () => {
    const section = text.split(/^## When to use$/m)[1]?.split(/^## /m)[0] ?? '';
    assert.ok(section.includes('GPX'));
    assert.ok((section.match(/^- /gm) ?? []).length >= 3);
  });
});
