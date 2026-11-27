import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fixAllCaps } from '../src/lib/text-case';

describe('fixAllCaps', () => {
  it('title-cases names typed in ALL CAPS, keeping Spanish particles lowercase', () => {
    assert.equal(fixAllCaps('LA PUEBLA'), 'La Puebla');
    assert.equal(fixAllCaps('PUERTO DE LA MORCUERA'), 'Puerto de la Morcuera');
    assert.equal(fixAllCaps('ALTO DEL LEÓN'), 'Alto del León');
    assert.equal(fixAllCaps('SANT JOAN DE LES ABADESSES'), 'Sant Joan de les Abadesses');
    assert.equal(fixAllCaps("COL D'ASPIN"), "Col D'Aspin");
  });

  it('leaves mixed-case, short and empty values untouched', () => {
    for (const v of ['La Puebla', 'Soulor, Spandelles & Hautacam', 'BALAK Café', 'GR-10 Ruta', 'A', '', '123']) {
      assert.equal(fixAllCaps(v), v);
    }
    assert.equal(fixAllCaps(null), null);
    assert.equal(fixAllCaps(undefined), undefined);
  });
});
