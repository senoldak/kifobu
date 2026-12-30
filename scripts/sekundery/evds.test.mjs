import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eksilmeDenetle } from './evds.mjs';

test('eksilmeDenetle: kayıtlı tarih yeni yanıtta yoksa ya da seri boşsa durur', () => {
  const eski = { kurlar: { '2026-12-28': 1, '2026-12-29': 2 } };
  assert.throws(() => eksilmeDenetle('usd', eski, { kurlar: { '2026-12-29': 2 } }), /1 tarih eksik/);
  assert.throws(() => eksilmeDenetle('usd', null, { kurlar: {} }), /boş seri/);
  assert.throws(() => eksilmeDenetle('ito', { satirlar: [{ yil: 2026, ay: 10 }] }, { satirlar: [] }));
  eksilmeDenetle('usd', eski, { kurlar: { ...eski.kurlar, '2026-12-30': 3 } });
});
