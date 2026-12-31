import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ASGARI_YATIRIM, YILLIK_AZAMI_TAVAN, bkyIndirimiHesapla, gelirVergisi } from './vergi-istisnasi.ts';

test('gelirVergisi 2026: GİB rehberindeki sabit tutarlarla aynı (332 Seri No.lu Tebliğ)', () => {
  assert.equal(gelirVergisi(190_000, 2026), 28_500);
  assert.equal(gelirVergisi(400_000, 2026), 70_500);
  assert.equal(gelirVergisi(1_000_000, 2026), 232_500);
  assert.equal(gelirVergisi(5_300_000, 2026), 1_737_500);
  assert.equal(gelirVergisi(1_500_000, 2026, 'ucret'), 367_500);
  assert.equal(gelirVergisi(5_300_000, 2026, 'ucret'), 1_697_500);
  assert.equal(gelirVergisi(0, 2026), 0);
});

test('gelirVergisi 2027: Resmî Gazete tarifesindeki sabit tutarlarla aynı (337 Seri No.lu Tebliğ)', () => {
  assert.equal(gelirVergisi(240_000, 2027), 36_000);
  assert.equal(gelirVergisi(500_000, 2027), 88_000);
  assert.equal(gelirVergisi(1_270_000, 2027), 295_900);
  assert.equal(gelirVergisi(6_700_000, 2027), 2_196_400);
  assert.equal(gelirVergisi(1_900_000, 2027, 'ucret'), 466_000);
  assert.equal(gelirVergisi(6_700_000, 2027, 'ucret'), 2_146_000);
});

test('bkyIndirimiHesapla: yıl hem tarifeyi hem asgari yatırımı değiştirir', () => {
  const g = { yatirimTutari: 300_000, beyanMatrahi: 1_200_000, oranTuru: 'arge' } as const;
  const b26 = bkyIndirimiHesapla({ ...g, yil: 2026 });
  const b27 = bkyIndirimiHesapla({ ...g, yil: 2027 });
  assert.equal(b26.vergiFarki, 97_000); // 200.000 × %35 + 100.000 × %27
  assert.equal(b27.vergiFarki, 81_000); // tamamı %27 diliminde
  assert.equal(b26.asgariAltinda, false);
  assert.equal(b27.asgariAltinda, true);
});

test('ASGARI_YATIRIM: yönetmelik tutarı yeniden değerleme oranlarıyla artar', () => {
  assert.equal(ASGARI_YATIRIM[2026], Math.round(200_000 * 1.2549 * 100) / 100);
  assert.equal(ASGARI_YATIRIM[2027], Math.round(200_000 * 1.2549 * 1.2783 * 100) / 100);
});

test('bkyIndirimiHesapla: %75 oran, vergi farkı kademeli tarifeyle hesaplanır', () => {
  const r = bkyIndirimiHesapla({ yil: 2026, yatirimTutari: 400_000, beyanMatrahi: 3_000_000, oranTuru: 'standart' });
  assert.equal(r.uygulananOran, 0.75);
  assert.equal(r.indirim, 300_000);
  assert.equal(r.vergiFarki, 105_000); // 300.000 TL tamamı %35 diliminde
  assert.equal(r.efektifOran, 26.25);
  assert.equal(r.asgariAltinda, false);
});

test('bkyIndirimiHesapla: dilim sınırını aşan indirim iki dilimden vergi düşürür', () => {
  const r = bkyIndirimiHesapla({ yil: 2026, yatirimTutari: 500_000, beyanMatrahi: 1_200_000, oranTuru: 'arge' });
  assert.equal(r.indirim, 500_000);
  // 1.200.000 → 700.000: 200.000 × %35 + 300.000 × %27
  assert.equal(r.vergiFarki, 151_000);
});

test('bkyIndirimiHesapla: 2.500.000 TL tavanı ve beyan matrahı sınırı', () => {
  const t = bkyIndirimiHesapla({ yil: 2026, yatirimTutari: 5_000_000, beyanMatrahi: 10_000_000, oranTuru: 'standart' });
  assert.equal(t.indirim, YILLIK_AZAMI_TAVAN);
  assert.equal(t.tavanaTakildi, true);
  const m = bkyIndirimiHesapla({ yil: 2026, yatirimTutari: 1_000_000, beyanMatrahi: 300_000, oranTuru: 'arge' });
  assert.equal(m.indirim, 300_000);
  assert.equal(m.matrahaTakildi, true);
  assert.equal(m.vergiSonra, 0);
});

test('bkyIndirimiHesapla: asgari yatırımın altı işaretlenir; boş girdi sıfır döner', () => {
  assert.equal(bkyIndirimiHesapla({ yil: 2026, yatirimTutari: ASGARI_YATIRIM[2026] - 1, beyanMatrahi: 3_000_000, oranTuru: 'standart' }).asgariAltinda, true);
  const s = bkyIndirimiHesapla({ yil: 2026, yatirimTutari: 0, beyanMatrahi: 0, oranTuru: 'standart' });
  assert.equal(s.vergiFarki, 0);
  assert.equal(s.efektifOran, 0);
});
