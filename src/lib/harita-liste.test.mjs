import test from 'node:test';
import assert from 'node:assert/strict';
import { haritadanCikanListe } from './harita-liste.mjs';

test('Harita: liste sayfalaması çıkar', () => {
  for (const yol of ['/yatirimlar/2/', '/girisimler/8/', '/analiz/3/', '/gunluk-bulten/2/', '/konu/melek-yatirim/2/']) {
    assert.equal(haritadanCikanListe(yol), true, yol);
  }
});

test('Harita: ana listeler, girişim profilleri, günün özeti ve haberler kalır', () => {
  for (const yol of ['/yatirimlar/', '/girisimler/', '/konu/melek-yatirim/', '/girisim/aircar/', '/gunun-ozeti/2026-12-01/', '/gunluk-bulten/2026-10-11/', '/haber/x-2/', '/']) {
    assert.equal(haritadanCikanListe(yol), false, yol);
  }
});
