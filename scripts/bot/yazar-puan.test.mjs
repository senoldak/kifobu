// node --test scripts/bot/yazar-puan.test.mjs
// onbellekliPuanla: Decisions API (karar) birincil yol, Flash-Lite yedek. Ağa çıkılmaz: karar ve kall sahtedir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onbellekliPuanla, BANTLAR, PUAN_SURUMU, PUAN_YONERGESI, PUAN_SORUSU } from './yazar.mjs';

const ACIK = { GEMINI_API_KEY: 'K' };
const flashYok = async () => assert.fail('Flash çağrılmamalı');
const flash = (puanlar) => async () => ({ puanlar: puanlar.map((puan, nr) => ({ nr, puan })) });

test('onbellekliPuanla: karar açık → Flash çağrılmaz', async () => {
  const kayit = {};
  let girdi;
  const karar = async (a) => ((girdi = a), [70, 10]);
  const p = await onbellekliPuanla(['Birinci', 'İkinci'], ['x', 'y'], kayit, { kall: flashYok, karar, env: ACIK, zaman: 't1' });
  assert.deepEqual(p, [70, 10]);
  assert.deepEqual(kayit.x, { puan: 70, olcek: 100, surum: 2, kaynak: 'karar', zaman: 't1' });
  assert.deepEqual(kayit.y, { puan: 10, olcek: 100, surum: 2, kaynak: 'karar', zaman: 't1' });
  assert.equal(girdi.amac, 'yazar/puan');
  assert.equal(girdi.bantlar, BANTLAR);
  assert.equal(girdi.yonerge, PUAN_YONERGESI);
  assert.equal(girdi.soru('Birinci'), PUAN_SORUSU('Birinci'));
  assert.deepEqual(girdi.metinler, ['Birinci', 'İkinci']);
});

test("onbellekliPuanla: başarısız parça Flash'a", async () => {
  const kayit = {};
  let flashPrompt;
  const p = await onbellekliPuanla(['Birinci', 'İkinci'], ['x', 'y'], kayit, {
    karar: async () => [70, undefined],
    kall: async ({ prompt }) => ((flashPrompt = prompt), { puanlar: [{ nr: 0, puan: 33 }] }),
    env: ACIK,
    zaman: 't1',
  });
  assert.deepEqual(p, [70, 33]);
  assert.ok(flashPrompt.includes('0. İkinci') && !flashPrompt.includes('Birinci'));
  assert.equal(kayit.x.kaynak, 'karar');
  assert.deepEqual(kayit.y, { puan: 33, olcek: 100, surum: 2, kaynak: 'flash', zaman: 't1' });
});

test('onbellekliPuanla: null cevap puansız kalır', async () => {
  const kayit = {};
  const p = await onbellekliPuanla(['Birinci', 'İkinci'], ['x', 'y'], kayit, { karar: async () => [70, null], kall: flashYok, env: ACIK });
  assert.deepEqual(p, [70, undefined]);
  assert.deepEqual(Object.keys(kayit), ['x']);
});

test('onbellekliPuanla: anahtar yok → bugünkü yol', async () => {
  const kayit = {};
  const p = await onbellekliPuanla(['Birinci'], ['x'], kayit, {
    karar: async () => assert.fail('karar çağrılmamalı'),
    kall: flash([61]),
    env: {},
    zaman: 't1',
  });
  assert.deepEqual(p, [61]);
  assert.equal(kayit.x.kaynak, 'flash');
});

test('onbellekliPuanla: GEMINI_KARAR=0 → bugünkü yol', async () => {
  const p = await onbellekliPuanla(['Birinci'], ['x'], {}, {
    karar: async () => assert.fail('karar çağrılmamalı'),
    kall: flash([61]),
    env: { GEMINI_API_KEY: 'K', GEMINI_KARAR: '0' },
  });
  assert.deepEqual(p, [61]);
});

test('onbellekliPuanla: surum 1 kaydı yeniden sorulur', async () => {
  const kayit = { x: { puan: 95, olcek: 100, zaman: 't0' }, y: { puan: 50, olcek: 100, surum: 2, kaynak: 'flash', zaman: 't0' } };
  let metinler;
  const p = await onbellekliPuanla(['Eski', 'Güncel'], ['x', 'y'], kayit, {
    karar: async (a) => ((metinler = a.metinler), [40]),
    kall: flashYok,
    env: ACIK,
    zaman: 't1',
  });
  assert.deepEqual(metinler, ['Eski']);
  assert.deepEqual(p, [40, 50]);
  assert.equal(kayit.x.surum, 2);
});

test('BANTLAR ve PUAN_SURUMU brifteki değerlerde', () => {
  assert.equal(PUAN_SURUMU, 2);
  assert.deepEqual(BANTLAR.map((b) => b.temsil), [0, 17, 45, 62, 80, 95]);
  assert.ok(!PUAN_YONERGESI.includes('Başlıklar:') && PUAN_YONERGESI.includes('Kararsızsan düşük'));
});
